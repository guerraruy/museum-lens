"""Add substantive complementary sources from the frozen evaluation to the local release."""
from collections import Counter
import sqlite3

from expand import MANIFEST, RELEASE, catalog_date, nature_of, sources_for
from prepare_sample import (
    EVALUATION, WORK, embedding, encode, json_lines, licensed_url, normalize,
    parts, read, require, search_term, sha, write,
)

HOSTS = {"si": ("n2t.net",), "dm": ("digital.deutsches-museum.de",)}
MIN_NEW_WORDS = 60
MIN_PASSAGE_WORDS = 35


def substantive(sections):
    return {search_term(section["text"]): len(section["text"].split()) for section in sections
            if len(section["text"].split()) >= MIN_PASSAGE_WORDS}


def main():
    release = read(RELEASE)
    existing = {item["source_key"] for item in release["records"]}
    seen = set().union(*(substantive(item["revision"]["original_fields"]["sections"])
                         for item in release["records"]))
    candidates = [entry for entry in json_lines(MANIFEST)
                  if entry["mode"] == "text" and entry["id"] not in existing
                  and entry["id"] not in release["exclusions"]]
    sources = sources_for(candidates)
    added = Counter()
    skipped = Counter()
    cache_path = EVALUATION / ".cache/embeddings.sqlite"
    with sqlite3.connect(f"{cache_path.as_uri()}?mode=ro", uri=True) as cache:
        for entry in sorted(candidates, key=lambda row: (-row["narrative_words"], row["id"])):
            key = entry["id"]
            museum = key[:2]
            row = sources[museum][entry["original_id"]]
            passages = substantive(parts(row, museum)["sections"])
            if sum(words for text, words in passages.items() if text not in seen) < MIN_NEW_WORDS:
                skipped["sparse or repeated narrative"] += 1
                continue
            item = normalize(museum, row, None, key, entry, {},
                             "Substantive original passages from the evaluated complementary corpus")
            revision = item["revision"]
            require(licensed_url(revision["citation_url"], HOSTS[museum]), f"Untrusted source URL for {key}.")
            require(revision["text_sha256"] == entry["text_sha256"], f"Canonical content changed for {key}.")
            vector = embedding(cache, revision["text_sha256"])
            if vector is None:
                skipped["missing compatible vector"] += 1
                continue
            nature = nature_of(museum, row)
            _, _, period = catalog_date(museum, row, nature)
            item["entry"]["nature"] = nature
            if period:
                start, end, role = period
                item["entry"].update(period_start_year=start, period_end_year=end, period_role=role)
            item["embedding_reused"] = True
            release["vectors"][revision["text_sha256"]] = vector
            release["records"].append(item)
            seen.update(passages)
            added[museum] += 1

    require(all(added[museum] for museum in HOSTS), "Expected new evidence from both institutions.")
    release["rules_version"] = "local-development-evidence-v1"
    path = WORK / "discovery.json"
    payload = (encode(release) + "\n").encode()
    write(path, payload)
    counts = Counter(item["entry"]["role"] for item in release["records"])
    print(f"Prepared local-{sha(payload)[:16]} with {dict(counts)}.")
    print(f"Added {dict(added)}. Skipped {dict(skipped)}.")


if __name__ == "__main__":
    main()
