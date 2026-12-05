"""Plan costs locally and cache only OpenAI embedding calls in a resumable SQLite file."""
import argparse
import base64
import fcntl
import json
import os
import re
import sqlite3
import ssl
from urllib.error import HTTPError, URLError
from urllib.request import HTTPRedirectHandler, HTTPSHandler, Request, build_opener

import certifi
import numpy as np
import tiktoken

from prepare import CACHE, HERE, SIZING, digest, json_lines, json_read, json_write

SMALL = "text-embedding-3-small"
LARGE = "text-embedding-3-large"
RATES = {SMALL: 2, LARGE: 13}  # US cents / million tokens
CAP = 100_000_000  # 100 USD cents, expressed in millionths of a cent
BATCH_ITEMS = 72
BATCH_TOKENS = 24_000
CHUNK_THRESHOLD = 650
CHUNK_BODY = 410
SNIPPET_TOKENS = 450
CONFIGS = {"A": (SMALL, 512), "B": (SMALL, 1536), "C": (LARGE, 512), "D": (LARGE, 1536)}
ENDPOINT = "https://api.openai.com/v1/embeddings"

previous_tokenizer = SIZING / ".cache/tokenizer"
os.environ.setdefault("TIKTOKEN_CACHE_DIR", str(previous_tokenizer if previous_tokenizer.exists()
                                              else CACHE / "tokenizer"))
ENCODER = tiktoken.get_encoding("cl100k_base")


def tokens(text):
    return ENCODER.encode_ordinary(text)


def token_count(text):
    return len(tokens(text))


def load_inputs():
    manifest = {row["id"]: row for row in json_lines(HERE / "corpus-manifest.jsonl")}
    docs = {row["id"]: row for row in json_lines(CACHE / "documents.jsonl")}
    intents = json_read(HERE / "queries.json")["intents"]
    if manifest.keys() != docs.keys() or any(
        doc["id"] != ident or digest(doc["text"]) != manifest[ident]["text_sha256"]
        for ident, doc in docs.items()
    ):
        raise ValueError("Prepared text differs from corpus manifest. Run prepare.py --replay.")
    queries = {f"{q['id']}/{lang}": text for q in intents for lang, text in q["queries"].items()}
    visual = {key: doc for key, doc in docs.items() if manifest[key]["mode"] == "visual"}
    extra = {key: doc for key, doc in docs.items() if manifest[key]["mode"] == "text"}
    return manifest, visual, extra, queries, intents


def split_large(text, limit):
    """Return Python-character offsets into a normalized source section."""
    if token_count(text) <= limit:
        yield 0, len(text)
        return
    boundaries = [m.end() for m in re.finditer(r"[.!?][”’\"]?\s+", text)]
    if not boundaries:
        boundaries = [m.end() for m in re.finditer(r"\s+", text)]
    midpoint = len(text) / 2
    cut = min(boundaries, key=lambda offset: abs(offset - midpoint)) if boundaries else len(text) // 2
    if cut == len(text):
        cut = len(text) // 2
    yield from split_large(text[:cut], limit)
    for start, end in split_large(text[cut:], limit):
        yield cut + start, cut + end


def chunk_pool(visual):
    output = {}
    for key, doc in visual.items():
        sections = doc["sections"]
        if token_count(doc["text"]) <= CHUNK_THRESHOLD or not sections:
            output[key] = doc
            continue
        # The title is repeated. The reference back to the full metadata remains the object ID.
        title = doc["header"].splitlines()[0]
        groups, group = [], []
        for section in sections:
            field = f"{section['field']}: "
            for start, end in split_large(section["text"], CHUNK_BODY - token_count(field)):
                fragment = field + section["text"][start:end].strip()
                item = (fragment, {k: section[k] for k in ("field", "note", "paragraph", "language")}
                        | {"start": start, "end": end})
                joined = "\n\n".join([*(text for text, _ in group), fragment])
                if group and token_count(joined) > CHUNK_BODY:
                    groups.append(group)
                    group = []
                group.append(item)
        if group:
            groups.append(group)
        if len(groups) < 2:
            output[key] = doc
            continue
        for index, group in enumerate(groups, 1):
            output[f"{key}#p{index}"] = {"id": key, "text": "\n\n".join([title, *(text for text, _ in group)]),
                                        "locations": [loc for _, loc in group]}
    return output


def texts(docs):
    return [doc["text"] for doc in docs.values()]


def key_from_file():
    path = REPO_ENV
    matches = []
    for line in path.read_text(encoding="utf-8").splitlines():
        match = re.fullmatch(r"\s*(?:export\s+)?OPENAI_API_KEY\s*=\s*(.*?)\s*", line)
        if match:
            matches.append(match[1].strip().strip("'\""))
    if len(matches) != 1 or not re.fullmatch(r"sk-[A-Za-z0-9_-]+", matches[0]):
        raise SystemExit("OPENAI_API_KEY is missing, duplicated, or invalid in .env.local.")
    return matches[0]


REPO_ENV = HERE.parents[1] / ".env.local"


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


class Cache:
    def __init__(self):
        CACHE.mkdir(exist_ok=True)
        self.opener = build_opener(
            NoRedirect(),
            HTTPSHandler(context=ssl.create_default_context(cafile=certifi.where())),
        )
        self.db = sqlite3.connect(CACHE / "embeddings.sqlite", timeout=30)
        self.db.execute("PRAGMA journal_mode=WAL")
        self.db.executescript("""
            CREATE TABLE IF NOT EXISTS embeddings (
                model TEXT, dim INTEGER, hash TEXT, vector BLOB, origin TEXT,
                PRIMARY KEY (model, dim, hash));
            CREATE TABLE IF NOT EXISTS requests (
                id INTEGER PRIMARY KEY, model TEXT, dim INTEGER, attempted_utc TEXT,
                estimated INTEGER, api_tokens INTEGER, status TEXT, request_id TEXT);
        """)

    def vectors(self, model, dim, origin=None):
        rows = self.db.execute(
            "SELECT hash, vector FROM embeddings WHERE model=? AND dim=? AND (? IS NULL OR origin=?)",
            (model, dim, origin, origin))
        return {key: np.frombuffer(value, dtype="<f4") for key, value in rows}

    def ledger(self):
        rows = self.db.execute(
            "SELECT model,dim,status,count(*),sum(estimated),sum(coalesce(api_tokens,0)) "
            "FROM requests GROUP BY model,dim,status ORDER BY model,dim,status"
        )
        records = []
        for model, dim, status, count, estimate, api in rows:
            records.append(dict(model=model, dimensions=dim, status=status, requests=count,
                                local_tokens_submitted=estimate, api_tokens=api,
                                calculated_usd=api * RATES[model] / CAP,
                                reserved_uncertain_usd=estimate * RATES[model] / CAP if status == "pending" else 0))
        return records

    def reserve(self, model, dim, count):
        with self.db:
            self.db.execute("BEGIN IMMEDIATE")
            rows = self.db.execute(
                "SELECT model,sum(coalesce(api_tokens,estimated)) FROM requests "
                "WHERE status IN ('ok','pending') GROUP BY model"
            )
            spent = sum(used * RATES[name] for name, used in rows)
            # Charge a small separate local safety margin at every reservation.
            if spent + count * RATES[model] > CAP * 0.99:
                raise SystemExit("The next batch would exceed the available budget.")
            cursor = self.db.execute(
                "INSERT INTO requests VALUES (NULL,?,?,datetime('now'),?,NULL,'pending',NULL)",
                (model, dim, count))
        return cursor.lastrowid

    def fetch(self, model, dim, values):
        cached = self.vectors(model, dim, "api")
        missing = {digest(value): value for value in values if digest(value) not in cached}
        if not missing:
            return cached
        key = key_from_file()
        batch, size = [], 0
        for sha, value in missing.items():
            n = token_count(value)
            if not 0 < n <= 8191:
                raise ValueError(f"Embedding input has {n} tokens (SHA-256 {sha}).")
            if batch and (len(batch) >= BATCH_ITEMS or size + n > BATCH_TOKENS):
                self.post(model, dim, key, batch, size)
                batch, size = [], 0
            batch.append((sha, value))
            size += n
        if batch:
            self.post(model, dim, key, batch, size)
        return self.vectors(model, dim, "api")

    def post(self, model, dim, key, batch, count):
        body = json.dumps({"model": model, "dimensions": dim, "encoding_format": "base64",
                           "input": [value for _, value in batch]}).encode("utf-8")
        request = Request(ENDPOINT, data=body, headers={"Authorization": f"Bearer {key}",
                                                       "Content-Type": "application/json"})
        attempt = self.reserve(model, dim, count)
        try:
            with self.opener.open(request, timeout=60) as response:
                request_id = response.headers.get("x-request-id")
                data = json.load(response)
        except HTTPError as error:
            # Do not log provider messages. An auth response may contain a fragment of the credential.
            try:
                code = json.loads(error.read()).get("error", {}).get("code") or ""
            except (ValueError, AttributeError):
                code = ""
            code = code if code in {"insufficient_quota", "invalid_api_key", "rate_limit_exceeded",
                                    "model_not_found", "billing_hard_limit_reached"} else ""
            if error.code < 500 and error.code != 408:
                with self.db:
                    self.db.execute("UPDATE requests SET status=?,request_id=? WHERE id=?",
                                    (f"http_{error.code}" + ("_" + code if code else ""),
                                     error.headers.get("x-request-id"), attempt))
            raise SystemExit(f"The embedding API returned HTTP {error.code} {code}. Completed batches are cached.")
        except (URLError, TimeoutError, ValueError, OSError):
            raise SystemExit("No API response is available. The batch reservation remains pending and earlier results are cached.")
        cost_tokens = data["usage"]["prompt_tokens"]
        items = sorted(data["data"], key=lambda row: row["index"])
        if [item["index"] for item in items] != list(range(len(batch))):
            raise ValueError("Unexpected embedding indexes. Request stays reserved.")
        vectors = [base64.b64decode(item["embedding"], validate=True) for item in items]
        if cost_tokens < 0 or any(len(vector) != dim * 4 or
                                  not np.isfinite(np.frombuffer(vector, dtype="<f4")).all() for vector in vectors):
            raise ValueError("Unexpected embedding response. Request stays reserved.")
        with self.db:
            self.db.executemany("INSERT OR REPLACE INTO embeddings VALUES (?,?,?,?, 'api')",
                                [(model, dim, sha, vector) for (sha, _), vector in zip(batch, vectors)])
            self.db.execute("UPDATE requests SET status='ok',api_tokens=?,request_id=? WHERE id=?",
                            (cost_tokens, request_id, attempt))
        print(f"{model} {dim} / batch {attempt} / {len(batch)} vectors / {cost_tokens} API tokens", flush=True)

    def derive(self, model, values, from_dim=1536, to_dim=512):
        cached = self.vectors(model, from_dim, "api")
        hashes = set(map(digest, values))
        with self.db:
            self.db.executemany("INSERT OR IGNORE INTO embeddings VALUES (?,?,?,?,?)",
                                [(model, to_dim, sha, unit(cached[sha][:to_dim]).astype("<f4").tobytes(),
                                  f"prefix_{from_dim}") for sha in sorted(hashes)])


def unit(matrix):
    scale = np.linalg.norm(matrix, axis=-1, keepdims=True)
    if np.any(~np.isfinite(scale)) or np.any(scale == 0):
        raise ValueError("Invalid embedding norm.")
    return matrix / scale


def sample_texts(manifest, visual, queries):
    ordered = sorted(visual, key=lambda key: token_count(visual[key]["text"]))
    sample = []
    for lang in ("en", "de"):
        ids = [key for key in ordered if manifest[key]["language"] == lang]
        sample.extend(visual[ids[round((len(ids) - 1) * fraction)]]["text"]
                      for fraction in (0.03, 0.30, 0.65, 0.92, 0.99))
    sample.extend(queries[key] for key in ("drum-memory/en", "crista/it", "morse-bell/pt-BR"))
    return sample


def total(values):
    return sum(map(token_count, set(values)))


def plan():
    manifest, visual, extra, queries, _ = load_inputs()
    chunks = chunk_pool(visual)
    sample = sample_texts(manifest, visual, queries)
    visual_text, query_text = texts(visual), list(queries.values())
    visual_query = total(visual_text + query_text)
    probe_extra = total(sample)
    complements = total(texts(extra))
    changed = set(texts(chunks)) - set(visual_text)
    chunk_extra = total(changed)
    baseline = visual_query * sum(RATES.values()) / CAP
    probe = probe_extra * sum(RATES.values()) / CAP
    later = (complements + chunk_extra) * max(RATES.values()) / CAP
    result = {
        "rates_usd_per_million": {key: rate / 100 for key, rate in RATES.items()},
        "budget_usd": 1.0, "visual_tokens": total(visual_text), "query_tokens": total(query_text),
        "visual_query_unique_tokens": visual_query, "calibration_unique_texts": len(set(sample)),
        "calibration_tokens_per_model": probe_extra,
        "max_visual_input_tokens": max(map(token_count, visual_text)),
        "max_complement_input_tokens": max(map(token_count, texts(extra))),
        "complement_tokens": complements, "new_chunk_tokens": chunk_extra,
        "chunked_records": len({doc["id"] for doc in chunks.values() if "locations" in doc}),
        "visual_chunk_vectors": len(chunks), "visual_whole_vectors": len(visual),
        "baseline_1536_usd": baseline, "calibration_extra_usd": probe,
        "baseline_with_verified_prefix_usd": baseline + probe,
        "baseline_four_direct_usd": baseline * 2, "later_reserve_usd": later,
        "estimated_with_prefix_usd": baseline + probe + later,
        "worst_plan_four_direct_usd": baseline * 2 + later,
        "remaining_margin_with_prefix_usd": 1 - baseline - probe - later,
        "queries_sha256": digest((HERE / "queries.json").read_text(encoding="utf-8")),
        "manifest_sha256": digest((HERE / "corpus-manifest.jsonl").read_text(encoding="utf-8")),
    }
    if max(result["max_visual_input_tokens"], result["max_complement_input_tokens"]) > 8191:
        raise ValueError("Experiment contains an input over the API limit.")
    json_write(HERE / "cost-plan.json", result)
    print(json.dumps(result, indent=2))
    return result


def initial():
    estimate = json_read(HERE / "cost-plan.json")
    for filename, key in (("queries.json", "queries_sha256"), ("corpus-manifest.jsonl", "manifest_sha256")):
        if digest((HERE / filename).read_text(encoding="utf-8")) != estimate[key]:
            raise SystemExit("Queries or the manifest changed after the estimate.")
    if estimate["worst_plan_four_direct_usd"] > 0.99:
        raise SystemExit("Recalculate the plan with room for the four-pass alternative.")
    manifest, visual, _, queries, _ = load_inputs()
    all_text = texts(visual) + list(queries.values())
    sample = sample_texts(manifest, visual, queries)
    cache = Cache()
    calibration = {}
    for model in (SMALL, LARGE):
        short = cache.fetch(model, 512, sample)
        full = cache.fetch(model, 1536, sample)
        shas = list(dict.fromkeys(map(digest, sample)))
        direct = np.vstack([short[sha] for sha in shas])
        prefix = unit(np.vstack([full[sha][:512] for sha in shas]))
        maximum_delta = float(np.max(np.abs(prefix - direct)))
        norms = np.linalg.norm(direct, axis=1)
        cosine = np.sum(prefix * unit(direct), axis=1)
        equivalence = maximum_delta <= 0.00001 and float(cosine.min()) >= 0.99999
        calibration[model] = {"samples": len(shas), "max_abs_delta_float32": maximum_delta,
                              "min_cosine": float(cosine.min()), "max_direct_norm_error": float(np.max(abs(norms - 1))),
                              "use_prefix": equivalence}
    json_write(CACHE / "calibration.json", calibration)
    for model in (SMALL, LARGE):
        cache.fetch(model, 1536, all_text)
        if calibration[model]["use_prefix"]:
            cache.derive(model, all_text)
        else:
            cache.fetch(model, 512, all_text)
    print(json.dumps(calibration, indent=2))


def supplemental(config):
    _, visual, extra, _, _ = load_inputs()
    model, dim = CONFIGS[config]
    visual_text = set(texts(visual))
    cache = Cache()
    cache.fetch(model, dim, sorted(set(texts(chunk_pool(visual))) - visual_text))
    cache.fetch(model, dim, sorted(set(texts(extra)) - visual_text))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("stage", choices=("plan", "initial", "supplemental", "ledger"))
    parser.add_argument("--config", choices=CONFIGS)
    args = parser.parse_args()
    if args.stage == "plan":
        plan()
    elif args.stage == "ledger":
        print(json.dumps(Cache().ledger(), indent=2))
    else:
        if args.stage == "supplemental" and not args.config:
            parser.error("supplemental requires --config")
        CACHE.mkdir(exist_ok=True)
        with (CACHE / "paid-run.lock").open("a") as lock:
            try:
                fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
            except BlockingIOError:
                raise SystemExit("A paid run is already using this cache.")
            if args.stage == "initial":
                initial()
            else:
                supplemental(args.config)
