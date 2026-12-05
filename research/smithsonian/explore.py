#!/usr/bin/env python3
"""Bounded sampling of the Smithsonian's public S3 export and local statistics."""

import argparse
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from html import unescape
import json
from pathlib import Path
import random
import re
from statistics import mean, median
import time
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen
from xml.etree import ElementTree

BUCKET = "https://smithsonian-open-access.s3.us-west-2.amazonaws.com/"
UNITS = ("NMAH", "NASM")
SEED = 42567
WINDOW = 512 * 1024
THEMES = {
    "astronomia_espaco": r"telescope|astronom|spectrograph|orrery|astrolabe|spacecraft|space shuttle|space suit|spacesuit|lunar|apollo|satellite|space station|space probe|observatory|meteorite|planetarium|sundial",
    "fisica_instrumentos": r"galvanometer|electrometer|electroscope|spectromet|interferomet|barometer|thermomete|vacuum pump|polarimet|prism|spectroscop|optical bench|physics|scientific instruments|micrometer|magnetomet|photometer|electricity demonstration",
    "medicina_biologia": r"microscop|medical|medicine|surgical|surgery|dental|dentistry|vaccine|stethoscope|anesthe|prosthe|pharmacy|pharmaceutical|apothecar|hypodermic|x-ray|laboratory",
    "comunicacao": r"telegraph|telephone|telephon|television|radio receiv|radio transmi|crystal radio|transceiver|broadcast|microphone|phonograph|printing press|typewriter|wireless|telecommunication|communications equipment",
    "computacao_matematica": r"comput[ei]|calculat|arithmomet|slide rule|mathematic|abacus|tabulat|punched card|adding machine|planimeter|analog computer|data processing",
    "transportes_aviacao": r"aircraft|airplane|aeroplane|airship|helicopter|glider|biplane|airplane propeller|aviation|locomotive|railroad|railway|streetcar|automobile|bicycle|steamboat|steamship|motorcycle",
    "navegacao_tempo": r"sextant|octant|chronomet|compass|navigation|theodolite|surveying|clock|timekeeping|pocket watch|sundial|quadrant|dead reckoning|gyrocompass|gyroscope|flight instrument",
    "energia_industria": r"steam engine|steam turbine|steam boiler|electric motor|electric generator|electrical generator|dynamo|electric lamp|light bulb|windmill|hydroelectric|battery|solar cell|power generation|machine tool|lathe|sewing machine|internal combustion|electric power",
}
THEMES = {key: re.compile(value, re.I) for key, value in THEMES.items()}
NARRATIVE = re.compile(
    r"(?:description(?: \(brief\))?|brief description|long description|summary|"
    r"historical(?: note| information)?|history|curatorial note|label text|exhibit label|"
    r"key accomplishment\(s\)|impact or innovation)", re.I,
)
ROLE = re.compile(r"invent|manufactur|maker|designer|developer|producer|patentee|company|fabricat|construct|builder|workshop|institution", re.I)
DISCIPLINES = re.compile(
    r"\b(?:astronomy|aeronautics|physics|chemistry|biology|mathematics|engineering|medicine|"
    r"dentistry|pharmacy|meteorology|geology|computer science|optics|botany|zoology)\b", re.I,
)
TYPE_MARKERS = {
    "replica": r"\breplica(?:s)?\b",
    "reproduction": r"\breproduc(?:tion|tions|ed)\b|\bfacsimile(?:s)?\b",
    "model": r"\b(?:patent|scale|display|instructional|demonstration|wind tunnel) model\b|\bmodel,|\bmodel$",
}
WORD = re.compile(r"\b[\w]+(?:[’'-][\w]+)*\b")
TAG = re.compile(r"</?[a-zA-Z][^>]*>")
SPACES = re.compile(r"\s+")


def fetch(url, byte_range=None, limit=WINDOW + 1):
    headers = {"User-Agent": "MuseumLensResearch/1.0"}
    if byte_range:
        headers["Range"] = f"bytes={byte_range[0]}-{byte_range[1]}"
    for attempt in range(3):
        try:
            with urlopen(Request(url, headers=headers), timeout=30) as response:
                if byte_range and response.status != 206:
                    raise RuntimeError(f"S3 ignored the Range header: {url}")
                body = response.read(limit + 1)
                if len(body) > limit:
                    raise RuntimeError(f"Byte limit exceeded: {url}")
                return body, response.headers
        except (URLError, TimeoutError) as error:
            if attempt == 2 or (isinstance(error, HTTPError) and error.code not in {429, 500, 502, 503, 504}):
                raise
            time.sleep(2**attempt)


def shard_plan(unit, randomizer):
    prefix = f"metadata/edan/{unit.lower()}/"
    body, _ = fetch(BUCKET + "?" + urlencode({"list-type": 2, "prefix": prefix}))
    root = ElementTree.fromstring(body)
    if root.findtext("{*}IsTruncated") == "true":
        raise RuntimeError(f"S3 listing truncated: {prefix}")
    shards = [
        {"key": entry.findtext("{*}Key"), "bytes": int(entry.findtext("{*}Size")),
         "modified": entry.findtext("{*}LastModified")}
        for entry in root.findall("{*}Contents")
        if re.fullmatch(prefix + r"[0-9a-f]{2}\.txt", entry.findtext("{*}Key", ""))
    ]
    chosen = randomizer.sample([entry for entry in shards if entry["bytes"]], 20 if unit == "NMAH" else 48)
    windows = []
    for entry in sorted(chosen, key=lambda row: row["key"]):
        size = entry["bytes"]
        start = randomizer.randrange(size - WINDOW + 1) if unit == "NMAH" and size > WINDOW else 0
        end = min(start + WINDOW, size) - 1
        windows.append({**entry, "start": start, "end": end})
    directory = {"shards": len(shards), "nonempty": sum(bool(entry["bytes"]) for entry in shards),
                 "bytes_excluding_index": sum(entry["bytes"] for entry in shards),
                 "modified_from": min(entry["modified"] for entry in shards),
                 "modified_to": max(entry["modified"] for entry in shards)}
    return windows, directory


def read_window(window):
    url = BUCKET + window["key"]
    start, end = window["start"], window["end"]
    entire = start == 0 and end == window["bytes"] - 1
    body, headers = fetch(url, None if entire else (start, end))
    if len(body) != end - start + 1:
        raise RuntimeError(f"Shard size changed during collection: {url}")
    if not entire and headers.get("Content-Range") != f"bytes {start}-{end}/{window['bytes']}":
        raise RuntimeError(f"Received byte range differs from the planned range: {url}")
    offset = start
    records = []
    for index, line in enumerate(body.splitlines(keepends=True)):
        line_start = offset
        offset += len(line)
        if (start and index == 0) or (not line.endswith(b"\n") and end + 1 < window["bytes"]):
            continue
        if line.strip():
            record = json.loads(line)
            records.append({
                "source": {"url": url, "byte_offset": line_start},
                "record": record,
            })
    manifest = {**window, "downloaded_bytes": len(body), "json_lines": len(records),
                "etag": headers.get("ETag")}
    return manifest, records


def clean(text):
    return SPACES.sub(" ", TAG.sub(" ", unescape(text))).strip()


def fields(record):
    content = record["content"]
    return (content.get(key) or {} for key in ("freetext", "indexedStructured", "descriptiveNonRepeating"))


def entries(free, key):
    return [item for item in free.get(key, []) if item.get("content") and clean(item["content"])]


def values(free, key):
    return [clean(item["content"]) for item in entries(free, key)]


def classify(record):
    free, indexed, _ = fields(record)
    text = " | ".join([record.get("title", "")] + values(free, "objectType")
                      + values(free, "topic") + indexed.get("topic", []) + indexed.get("object_type", []))
    return [key for key, pattern in THEMES.items() if pattern.search(text)]


def native_id(record):
    return record["content"]["descriptiveNonRepeating"]["record_ID"]


def source_links(record):
    _, _, descriptive = fields(record)
    return {
        "ark": descriptive.get("guid"),
        "record_link_field": descriptive.get("record_link"),
    }


def acquire():
    randomizer = random.Random(SEED)
    by_unit = {}
    manifest = {}
    for unit in UNITS:
        windows, directory = shard_plan(unit, randomizer)
        with ThreadPoolExecutor(max_workers=8) as executor:
            results = list(executor.map(read_window, windows))
        seen = {}
        for _, rows in results:
            for row in rows:
                record = row["record"]
                if record.get("unitCode") == unit and record.get("type") == "edanmdm":
                    seen.setdefault(native_id(record), row)
        candidates = sorted(seen.values(), key=lambda row: native_id(row["record"]))
        for row in candidates:
            row["matched_themes"] = classify(row["record"])
            row["links"] = source_links(row["record"])
        by_unit[unit] = candidates
        manifest[unit] = {**directory, "windows": [window for window, _ in results],
                          "eligible_unique_records": len(candidates)}
    return {"collected_at_utc": datetime.now(timezone.utc).isoformat(timespec="seconds"),
            "units": manifest, "candidates": by_unit}


def sample(capture):
    randomizer = random.Random(SEED)
    groups = capture["candidates"]
    selected = []
    used = set()
    for unit in UNITS:
        for row in randomizer.sample(groups[unit], 100):
            selected.append({**row, "links": source_links(row["record"]), "stratum": "general"})
            used.add(native_id(row["record"]))
    eligible = {theme: {unit: [row for row in groups[unit] if theme in row["matched_themes"]]
                        for unit in UNITS} for theme in THEMES}
    # Rare themes choose first; alternate units where both still have eligible rows.
    for theme in sorted(THEMES, key=lambda key: sum(map(len, eligible[key].values()))):
        pools = []
        for unit in UNITS:
            rows = eligible[theme][unit].copy()
            randomizer.shuffle(rows)
            pools.append(iter(rows))
        for index in range(26):
            first, second = pools[index % 2], pools[(index + 1) % 2]
            row = next((row for row in first if native_id(row["record"]) not in used), None)
            if row is None:
                row = next((row for row in second if native_id(row["record"]) not in used), None)
            if row is None:
                break
            used.add(native_id(row["record"]))
            selected.append({**row, "links": source_links(row["record"]),
                             "stratum": "thematic", "theme": theme})
    return {"collected_at_utc": capture["collected_at_utc"], "seed": SEED,
            "source": BUCKET, "units": capture["units"], "records": selected}


def distinct(texts):
    unique = {}
    for text in texts:
        if text:
            unique.setdefault(text.casefold(), text)
    return list(unique.values())


def description(record):
    free, _, _ = fields(record)
    return list(dict.fromkeys(clean(item["content"]) for item in entries(free, "notes")
                              if NARRATIVE.fullmatch(item["label"].strip())))


def media(record):
    _, _, descriptive = fields(record)
    return (descriptive.get("online_media") or {}).get("media", [])


def rights(item):
    return (item.get("usage") or {}).get("access")


def images(record):
    return [item for item in media(record) if item.get("type") == "Images"
            and (item.get("content") or item.get("thumbnail"))]


def models(record):
    return [item for item in media(record) if re.search(r"3d|model", item.get("type", ""), re.I)]


def normalized_title(record):
    return " ".join(WORD.findall(record.get("title", "").casefold()))


def semantic_text(record):
    free, indexed, _ = fields(record)
    sections = [
        ("Title", [clean(record.get("title", ""))]),
        ("Object type", values(free, "objectType") or indexed.get("object_type", [])),
        ("Date", values(free, "date") or indexed.get("date", [])),
        ("People / organizations", [f'{item["label"]}: {clean(item["content"])}' for item in entries(free, "name")]),
        ("Place", values(free, "place") or indexed.get("place", [])),
        ("Topics", values(free, "topic") + indexed.get("topic", [])),
        ("Materials", [clean(item["content"]) for item in entries(free, "physicalDescription")
                       if has_material(item)]),
        ("Description", description(record)),
    ]
    return "\n".join(f"{label}: {' | '.join(distinct(texts))}"
                     for label, texts in sections if any(texts))


def has_material(item):
    content = clean(item["content"])
    return bool(re.search(r"material|medium", item.get("label", ""), re.I)
                or re.search(r"\([^)]*\b(?:metal|wood|material|fabric|plastic|glass|medium)\b[^)]*\)$", content, re.I))


def distribution(numbers):
    ordered = sorted(numbers)
    if not ordered:
        return None
    return {"total": sum(ordered), "mean": round(mean(ordered), 2), "median": median(ordered),
            "min": ordered[0], "p25": ordered[(len(ordered) - 1) // 4],
            "p75": ordered[3 * (len(ordered) - 1) // 4],
            "p90": ordered[9 * (len(ordered) - 1) // 10], "max": ordered[-1]}


def summarize(rows, encoder):
    counts = Counter()
    media_rights = Counter()
    record_rights = Counter()
    media_types = Counter()
    model_rights = Counter()
    lengths, tokens, titles, fingerprints = [], [], [], []
    for row in rows:
        record = row["record"]
        free, indexed, descriptive = fields(record)
        notes = description(record)
        length = len(WORD.findall(" ".join(notes)))
        lengths.append(length)
        tokens.append(len(encoder.encode_ordinary(semantic_text(record))))
        title = normalized_title(record)
        if title:
            titles.append(title)
        if notes:
            fingerprints.append((title, " ".join(WORD.findall(" ".join(notes).casefold()))))
        photos = images(record)
        models_here = models(record)
        object_terms = " | ".join([record.get("title", "")] + values(free, "objectType"))
        counts.update(key for key, present in {
            "id": bool(record.get("id")), "record_ID": bool(descriptive.get("record_ID")),
            "title": bool(title), "narrative": bool(length), "narrative_under_40": length < 40,
            "narrative_120_plus": length >= 120,
            "date": bool(values(free, "date") or indexed.get("date")),
            "name": bool(values(free, "name") or indexed.get("name")),
            "maker_role": any(ROLE.search(item["label"]) for item in entries(free, "name")),
            "place": bool(values(free, "place") or indexed.get("place")),
            "coordinates": any(item.get("points") for item in indexed.get("geoLocation", [])),
            "materials": any(has_material(item) for item in entries(free, "physicalDescription")),
            "physical_description": bool(values(free, "physicalDescription")),
            "object_type": bool(values(free, "objectType") or indexed.get("object_type")),
            "topics": bool(values(free, "topic") or indexed.get("topic")),
            "discipline_hint": any(DISCIPLINES.search(text) for text in
                                   values(free, "topic") + indexed.get("topic", [])),
            "set": bool(values(free, "setName")),
            "credit": bool(values(free, "creditLine")),
            "provenance_label": any("provenance" in item["label"].casefold()
                                    for key in ("notes", "creditLine", "name") for item in entries(free, key)),
            "ark": bool(descriptive.get("guid")), "record_link_field": bool(descriptive.get("record_link")),
            "image": bool(photos), "image_cc0": any(rights(item) == "CC0" for item in photos),
            "image_2_plus": len(photos) > 1, "image_cc0_2_plus": sum(rights(item) == "CC0" for item in photos) > 1,
            "images_explicit_variants": any(item.get("resources") for item in photos),
            "model_media": bool(models_here), "model_cc0": any(rights(item) == "CC0" for item in models_here),
            **{key: bool(re.search(pattern, object_terms, re.I)) for key, pattern in TYPE_MARKERS.items()},
        }.items() if present)
        record_rights[(descriptive.get("metadata_usage") or {}).get("access") or "missing"] += 1
        media_rights.update(rights(item) or "missing" for item in photos)
        model_rights.update(rights(item) or "missing" for item in models_here)
        media_types.update(item.get("type") or "missing" for item in media(record))
    title_counts = Counter(titles)
    duplicate_titles = {title: count for title, count in title_counts.most_common() if count > 1}
    return {"n": len(rows), "presence": dict(counts),
            "narrative_words_all": distribution(lengths),
            "narrative_words_present": distribution([length for length in lengths if length]),
            "semantic_tokens": distribution(tokens),
            "metadata_rights": dict(record_rights), "image_rights_assets": dict(media_rights),
            "model_rights_assets": dict(model_rights), "media_types_assets": dict(media_types),
            "repeated_title_groups": len(duplicate_titles), "repeated_title_rows": sum(duplicate_titles.values()),
            "repeated_titles": dict(list(duplicate_titles.items())[:12]),
            "repeated_title_and_narrative_pairs": sum(count - 1 for count in Counter(fingerprints).values())}


def analyze(data):
    import tiktoken

    encoder = tiktoken.get_encoding("cl100k_base")
    rows = data["records"]
    group = {"total": rows}
    for stratum in ("general", "thematic"):
        group[stratum] = [row for row in rows if row["stratum"] == stratum]
        for unit in UNITS:
            group[f"{stratum}_{unit}"] = [row for row in group[stratum] if row["record"]["unitCode"] == unit]
    for theme in THEMES:
        group[theme] = [row for row in rows if row.get("theme") == theme]
    results = {key: summarize(subset, encoder) for key, subset in group.items()}
    for key in THEMES:
        results[key]["units"] = dict(Counter(row["record"]["unitCode"] for row in group[key]))
    return results


def write_json(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, default=Path(__file__).with_name("sample-records.json"))
    parser.add_argument("--capture", type=Path, help="Optional local cache for candidates and byte ranges")
    parser.add_argument("--analyze-only", action="store_true", help="Calculate statistics from the saved JSON")
    parser.add_argument("--sample-only", action="store_true", help="Collect the sample without tiktoken")
    args = parser.parse_args()
    if args.analyze_only:
        data = json.loads(args.out.read_text(encoding="utf-8"))
    else:
        if args.capture and args.capture.exists():
            capture = json.loads(args.capture.read_text(encoding="utf-8"))
        else:
            capture = acquire()
            if args.capture:
                write_json(args.capture, capture)
        data = sample(capture)
        write_json(args.out, data)
    if not args.sample_only:
        print(json.dumps(analyze(data), ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
