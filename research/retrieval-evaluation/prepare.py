"""Build the frozen experiment corpus from the existing normalized collection caches."""
import hashlib
import html
import json
import re
from collections import Counter, defaultdict, deque
from pathlib import Path

HERE = Path(__file__).resolve().parent
RESEARCH = HERE.parent
CACHE = HERE / ".cache"
SIZING = RESEARCH / "collection-sizing"
EXPANSION = RESEARCH / "collection-expansion"
INPUTS = {
    "si": SIZING / ".cache/candidates.jsonl",
    "dm": EXPANSION / ".cache/dm-records.jsonl",
}
QUOTAS = {"si": {"visual": 1000, "text": 620}, "dm": {"visual": 1000, "text": 80}}
DM_DOI = "https://doi.org/10.5281/zenodo.23390321"
CC0 = "https://creativecommons.org/publicdomain/zero/1.0/"
SEED = "museumlens-etapa4-v1"


def json_read(path):
    return json.loads(path.read_text(encoding="utf-8"))


def json_write(path, data):
    temporary = path.with_suffix(path.suffix + ".tmp")
    temporary.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    temporary.replace(path)


def json_lines(path):
    with path.open(encoding="utf-8") as file:
        yield from map(json.loads, file)


def write_lines(path, rows):
    temporary = path.with_suffix(path.suffix + ".tmp")
    with temporary.open("w", encoding="utf-8") as file:
        for row in rows:
            file.write(json.dumps(row, ensure_ascii=False, separators=(",", ":")) + "\n")
    temporary.replace(path)


def digest(text):
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def clean(text):
    text = html.unescape(text or "")
    text = re.sub(r"<(?:/?[A-Za-z][A-Za-z0-9:-]*)(?:\s[^<>]*)?\s*/?>", " ", text)
    return re.sub(r"\s+", " ", text).strip()


def distinct(values):
    cleaned = {}
    for value in values:
        value = clean(value)
        if value:
            cleaned.setdefault(value.casefold(), value)
    return list(cleaned.values())


def http_source(value):
    return re.sub(r"^http://", "https://", value)


def length_band(words):
    return str(sum(words >= n for n in (1, 40, 120, 300)))


def parts(row, museum):
    if museum == "dm":
        # The LIDO projection has already removed the editorial notice and duplicate notes.
        labels = ("Titel", "Inventarnummer", "Sachgruppe", "Objektart", "Schlagwörter",
                  "Beteiligte", "Datierung", "Material")
        actors = [" / ".join(filter(None, (a["role"], a["event"], a["name"]))) for a in row["actors"]]
        dates = [d["role"] + " / " + (d["display"] or " – ".join(
            dict.fromkeys(filter(None, (d["earliest"], d["latest"])))
        )) for d in row["dates"]]
        values = ([], [row["inventory"]], [row["classification"]], row["nature"], row["subjects"],
                  actors, dates, row["materials"])
        notes = ((n["kind"], i, n["language"], n["value"]) for i, n in enumerate(row["notes"])
                 if n["language"] in {"de", "und", ""})
    else:
        labels = ("Title", "Record ID", "Type", "Subjects", "Collection", "People and organizations",
                  "Dates", "Places", "Physical description")
        actors = [" / ".join(filter(None, pair)) for pair in row["names"]]
        dates = [" / ".join(filter(None, pair)) for pair in row["dates"]
                 if not re.search(r"accession|catalog|copyright|record|acqui", pair[0], re.I)]
        values = ([], [row["id"]], row["types"], row["topics"], row["sets"], actors,
                  dates or row["indexed_dates"], row["places"], row["physical"])
        notes = ((label, i, "en", value) for i, (label, value) in enumerate(row["notes"]))
    title = clean(row["title"])
    header = [(labels[0], title)]
    for label, entries in zip(labels[1:], values[1:]):
        if entries := [value for value in distinct(entries) if value.casefold() != title.casefold()]:
            header.append((label, " | ".join(entries)))
    sections = []
    seen = {value.casefold() for _, value in header}
    for field, number, language, value in notes:
        # EDAN notes already use the source paragraph boundaries. Some LIDO notes also carry breaks.
        for paragraph, raw in enumerate(re.split(r"\r?\n+|<br\s*/?>|</p>", value, flags=re.I)):
            value = clean(raw)
            if value and value.casefold() not in seen:
                seen.add(value.casefold())
                sections.append({"field": field, "note": number, "paragraph": paragraph,
                                 "language": language, "text": value})
    header_text = "\n".join(f"{label}: {value}" for label, value in header)
    text = "\n\n".join([header_text, *(f"{s['field']}: {s['text']}" for s in sections)])
    return {"text": text, "header": header_text, "sections": sections}


def first_photo(row, museum):
    if museum == "dm":
        asset = next(a for a in row["assets"] if a["type"] == "image" and a["open"])
        return {key: asset[key] for key in ("url", "license", "credit", "holder")}
    asset = row["photos"][0]
    return {"id": asset["key"], "url": asset.get("url") or asset.get("content") or asset.get("thumbnail"),
            "license": asset["access"]}


def normalize(row, museum, candidate):
    ident, mode, primary, words, family, _ = candidate
    dm = museum == "dm"
    document = parts(row, museum)
    license_ = row["metadata_license"] if dm else CC0
    provenance = ({"release": DM_DOI, "archive_member": row["archive_member"]}
                  if dm else {"shard": row["source_shard"], "offset": row["source_offset"], "ark": row["ark"]})
    manifest = {
        "id": ident, "original_id": row["id"], "inventory": row.get("inventory"),
        "title": clean(row["title"]), "institution": row["institution"] if dm else "Smithsonian Institution",
        "unit": row["unit"], "language": "de" if dm else "en", "mode": mode,
        "theme": primary, "themes": row["themes"], "series": family,
        "nature": row["nature"], "types": row["nature"] if dm else row["types"],
        "narrative_words": words, "quality_groups": sorted(set(row["flags"]) & {"A", "B", "C"}),
        "source": http_source(row["source"]), "provenance": provenance, "metadata_license": license_,
        "photo": first_photo(row, museum) if mode == "visual" else None,
        "text_sha256": digest(document["text"]),
    }
    metadata_fields = (("titles", "classification", "subjects", "actors", "dates", "materials", "relations")
                       if dm else ("names", "dates", "indexed_dates", "types", "topics", "sets", "places", "physical"))
    document["id"] = ident
    document["metadata"] = {key: row.get(key) for key in metadata_fields}
    return manifest, document


def eligible(row, museum, supply, known_bad):
    ident = museum + ":" + row["id"]
    flags = set(row["flags"])
    if museum == "dm":
        if row["language"] != "de":
            return None
        mode = "visual" if "A" in flags else "text" if "B_without_open_image" in flags else None
        primary, words, family = row["primary"], row["context_words"], row["classification"]
    else:
        mode = "visual" if "A" in flags else "text" if "B_without_photo" in flags else None
        primary = min(row["themes"], key=lambda theme: (supply[theme], theme), default=None)
        words, family = row["words"], row.get("series") or next(
            (name for name in row["sets"] if "Collection of" in name or "Collection" not in name), None
        )
    if not mode or not primary or ident in known_bad:
        return None
    return ident, mode, primary, words, family, row["title_key"]


def choose(pool, size, anchors, first_nasm=0):
    """Cover themes evenly, rotating through the available narrative lengths within each theme."""
    selected, titles, series = set(), Counter(), Counter()

    def add(candidate):
        ident, _, _, _, family, title = candidate
        if ident in selected:
            return False
        selected.add(ident)
        titles[title] += 1
        if family:
            series[family] += 1
        return True

    queues = defaultdict(lambda: defaultdict(deque))
    pool.sort(key=lambda c: (digest(SEED + c[0]), c[0]))
    for candidate in pool:
        ident, _, theme, words, _, _ = candidate
        if ident in anchors:
            add(candidate)
        else:
            queues[theme][length_band(words)].append(candidate)

    # Preserve a reasonable aviation/space contribution when many NMAH strata are available.
    if first_nasm:
        nasm = sum(key.startswith("si:nasm_") for key in selected)
        for candidate in pool:
            if nasm >= first_nasm:
                break
            if candidate[0].startswith("si:nasm_") and titles[candidate[-1]] < 5 and add(candidate):
                nasm += 1

    buckets = {theme: deque(groups[key] for key in sorted(groups)) for theme, groups in queues.items()}
    while len(selected) < size and buckets:
        for theme in sorted(buckets):
            bands = buckets[theme]
            while bands:
                queue = bands.popleft()
                candidate = queue.popleft()
                if queue:
                    bands.append(queue)
                _, _, _, _, family, title = candidate
                if titles[title] < 5 and (not family or series[family] < 75) and add(candidate):
                    break
            if not bands:
                del buckets[theme]
            if len(selected) == size:
                break
    if len(selected) != size:
        raise ValueError(f"Corpus quota {size}, selected {len(selected)}")
    return selected


def anchors_from_queries():
    data = json_read(HERE / "queries.json")
    return {r["id"] for q in data["intents"] for r in q["references"]}


def validate_literals(prepared, manifest):
    queries = json_read(HERE / "queries.json")
    for intent in queries["intents"]:
        for reference in intent["references"]:
            ident = reference["id"]
            if ident not in prepared:
                raise ValueError(f"Missing anchor {intent['id']} / {ident}")
            if reference["role"] != manifest[ident]["mode"]:
                raise ValueError(f"Wrong catalogue role {intent['id']} / {ident}")
            for item in reference.get("evidence", []):
                if item["literal"].casefold() not in prepared[ident]["text"].casefold():
                    raise ValueError(f"Evidence absent {intent['id']} / {ident}: {item['literal']}")


def build(replay):
    CACHE.mkdir(exist_ok=True)
    anchors = anchors_from_queries()
    supply = {k: v["total"]["A"] for k, v in json_read(SIZING / "statistics.json")["themes"].items()}
    # Two links for the Réaumur thermometer already failed in the earlier image audit.
    known_bad = {"dm:597462"}
    locked = {r["id"]: r for r in json_lines(HERE / "corpus-manifest.jsonl")} if replay else {}
    manifest, prepared = {}, {}
    for museum, path in INPUTS.items():
        if replay:
            chosen = set(locked)
        else:
            pools = defaultdict(list)
            for row in json_lines(path):
                if candidate := eligible(row, museum, supply, known_bad):
                    pools[candidate[1]].append(candidate)
            chosen = set().union(*(choose(pools[mode], n, anchors, 170 if museum == "si" and mode == "visual" else 0)
                                   for mode, n in QUOTAS[museum].items()))
        for row in json_lines(path):
            ident = museum + ":" + row["id"]
            if ident in chosen:
                candidate = eligible(row, museum, supply, known_bad)
                if not candidate or ident in manifest:
                    raise ValueError(f"Invalid or duplicate selected ID: {ident}")
                manifest[ident], prepared[ident] = normalize(row, museum, candidate)
    validate_literals(prepared, manifest)
    if replay and locked != manifest:
        raise ValueError("The regenerated corpus differs from the frozen manifest.")
    if not replay:
        write_lines(HERE / "corpus-manifest.jsonl", (manifest[key] for key in sorted(manifest)))
    write_lines(CACHE / "documents.jsonl", (prepared[key] for key in sorted(prepared)))
    print(Counter((r["language"], r["mode"]) for r in manifest.values()))
    print("Selected reference IDs:", len(anchors))


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--replay", action="store_true", help="Regenerate text from the frozen manifest.")
    build(parser.parse_args().replay)
