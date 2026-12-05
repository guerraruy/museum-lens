"""Incremental, restartable census. SQLite is local scratch storage."""
import argparse
import hashlib
import json
import re
import sqlite3
import time
from collections import Counter
from concurrent.futures import ProcessPoolExecutor
from itertools import chain
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

from snapshot import BUCKET, CACHE, filename, write_json

try:
    from orjson import loads
except ImportError:
    from json import loads

DIRECTORY = Path(__file__).resolve().parent
RULES_PATH = DIRECTORY / "selection-rules.json"
RULES = loads(RULES_PATH.read_bytes())

# The original exploration's field parsing is reused without invoking its sampler.
import sys
sys.dont_write_bytecode = True
sys.path.insert(0, str(DIRECTORY.parent / "smithsonian"))
from explore import NARRATIVE, WORD, clean, entries, fields, has_material

FLAGS = (
    "identity", "metadata_cc0", "image_cc0", "multiple_images_cc0", "variants",
    "full_image", "min_640_declared", "model_3d_cc0", "narrative", "words_0",
    "words_1_39", "words_40_119", "words_120_299", "words_300_plus",
    "date_useful", "date_index_only", "date_field_unparsed", "maker_inventor",
    "historical", "purpose", "technical", "relations", "physical", "topic",
    "generic_title", "admin_note", "repeated_note", "possible_shared_summary",
    "component_without_context", "identity_and_metadata_cc0", "photo_narrative",
    "photo_narrative_40", "photo_narrative_120", "ready_photo_narrative_40",
    "ready_photo_narrative_120", "A", "B", "B_with_photo", "B_without_photo", "C",
    "image_cc0_explicit_nonphoto", "any_catalogued_image", "image_cc0_thumb_only",
)
BITS = {name: 1 << idx for idx, name in enumerate(FLAGS)}
MAKER = re.compile(r"\b(?:maker|manufacturer|inventor|designer|fabricator|developer|builder|constructed by|made by|manufactured by|patentee)\b", re.I)
UNKNOWN = re.compile(r"^(?:unknown|unidentified|not known|n/?a|anonymous|various|undetermined|none|[? -]+)$", re.I)
TIME = re.compile(r"\b(?:[1-9]\d{3}|\d{1,2}(?:th|st|nd|rd)\s+century|\d{2,4}\s*(?:BCE|BC|CE|AD))\b", re.I)
DATE_ADMIN = re.compile(r"accession|acquisition|catalog|loan|donat|copyright|expir|exhibit|registration|certification|digitiz", re.I)
ADMIN = re.compile(r"transcrib|crowdsourc|catalog|inventory|^location$|^credit|on view|formerly displayed", re.I)
ADMIN_BLOCK = re.compile(r"^(?:help us (?:transcribe|identify)|this object is (?:not on display|currently on display)|location:\s|catalog(?:ue)? (?:number|no\.)|accession (?:number|no\.))", re.I)
CONTEXT = {
    "historical": re.compile(r"\b(?:histor(?:y|ical)|patented|first used|first introduced|introduced in|developed in|invented|dates? (?:from|back)|during the|since the)\b", re.I),
    "purpose": re.compile(r"\b(?:used (?:for|to|in)|designed (?:for|to)|intended (?:for|to)|to measure|to record|to calculate|served as|function(?:s|ed)? as|purpose|enabl(?:es|ed|ing))\b", re.I),
    "technical": re.compile(r"\b(?:operat(?:es|ed|ing|ion)|mechanism|mechanical|electrical|optical|pneumatic|hydraulic|rotat(?:es|ed|ion)|transmit(?:s|ted)|focal length|voltage|circuit|frequency|calibrat\w*|powered by|consists of|works by)\b", re.I),
    "relations": re.compile(r"\b(?:invented by|manufactured by|built by|designed by|made by|developed by|used by|in collaboration with|based on|replaced by)\b", re.I),
}
NATURE = {
    "patent_model": re.compile(r"\bpatent models?\b", re.I),
    "physical_model": re.compile(r"(?:^|[;|])\s*(?:models?$|model,)|\b(?:scale|display|instructional|demonstration|wind tunnel|physical|mathematical|half|ship|aircraft) models?\b|\bmodel (?:of|for)\b", re.I),
    "prototype": re.compile(r"\bprototype(?:s)?\b|\bexperimental (?:model|prototype)\b", re.I),
    "replica": re.compile(r"\breplica(?:s)?\b", re.I),
    "reproduction": re.compile(r"\b(?:reproduction|facsimile)s?\b", re.I),
    "component": re.compile(r"\b(?:component|spare part|replacement part|spare|subassembly|fragment)s?\b|(?:^|[;|])\s*(?:part|knob|dial|handle|switch|housing|bracket|plate|screw|gear)(?:s)?(?:,|\s+(?:for|of)|$)", re.I),
    "original_explicit": re.compile(r"\boriginal (?:artifact|instrument|prototype|equipment|object|apparatus)\b", re.I),
}
NONPHOTO = re.compile(r"\b(?:no image available|placeholder|artist['’]s (?:impression|rendering|conception)|digital rendering|rendered image|3d render|computer rendering|schematic diagram|line drawing|digitized transcript)\b", re.I)
LINK = re.compile(r"^https?://[^\s]+$", re.I)
NATIVE = re.compile(r"^(?:nmah_|nasm_)[a-z0-9_-]+$", re.I)
TOKEN = re.compile(r"[a-z0-9]+")
STRUCTURAL = ("title", "type", "topic", "collection", "maker")
DOCUMENT = RULES["series"]
ALIASES = {"microscopies": "microscopy", "media": "media", "series": "series",
           "lens": "lens", "lenses": "lens", "press": "press", "presses": "press",
           "batteries": "battery", "facilities": "facility", "compasses": "compass",
           "compass": "compass", "physics": "physics", "mathematics": "mathematics",
           "aeronautics": "aeronautics", "electronics": "electronics", "gas": "gas",
           "process": "process", "processes": "process", "glass": "glass", "x": "x"}
def vocabulary_tokens(value):
    return [ALIASES.get(token, token.removesuffix("s") if token.endswith("s") and len(token) > 4
                        and not token.endswith(("ss", "us", "ics", "is")) else token)
            for token in TOKEN.findall(value.lower())]


TRIE = {}
COLLECTIONS = {}
SUBTHEME_THEME = {}
for theme, subthemes in RULES["themes"].items():
    for subtheme, spec in subthemes.items():
        SUBTHEME_THEME[subtheme] = theme
        for strength, terms in (("specific", spec["specific_terms"]), ("context", spec["context_terms"])):
            for phrase in terms:
                node = TRIE
                for token in vocabulary_tokens(phrase):
                    node = node.setdefault(token, {})
                node.setdefault("", []).append((subtheme, strength, phrase))
        for name in spec["exact_collections"]:
            COLLECTIONS.setdefault(name.casefold(), []).append(subtheme)


def vocabulary(values):
    for value in values:
        tokens = vocabulary_tokens(value)
        for pos, token in enumerate(tokens):
            node = TRIE.get(token)
            while node:
                yield from node.get("", ())
                pos += 1
                node = node.get(tokens[pos]) if pos < len(tokens) else None


def distinct(values):
    return list({value.casefold(): value for value in values if value}.values())


def free_values(free, key):
    return [clean(item["content"]) for item in free.get(key, []) if isinstance(item.get("content"), str)]


def structured(record):
    free, indexed, descriptive = fields(record)
    title = clean(record.get("title") or (descriptive.get("title") or {}).get("content") or "")
    types = distinct(chain(free_values(free, "objectType"), indexed.get("object_type", [])))
    topics = distinct(chain(free_values(free, "topic"), indexed.get("topic", []), free_values(free, "keyword")))
    sets = distinct(clean(item["content"]) for item in free.get("setName", [])
                    if item.get("content") and item.get("label", "").casefold() == "see more items in")
    names = [(item.get("label", ""), clean(item["content"])) for item in free.get("name", []) if item.get("content")]
    makers = [(role, name) for role, name in names if name and MAKER.search(role) and not UNKNOWN.fullmatch(name)]
    return free, indexed, descriptive, title, types, topics, sets, names, makers


def extract_notes(free):
    seen = set()
    retained = []
    repeated = False
    admin = False
    for note in free.get("notes", []):
        label = note.get("label", "").strip()
        if not NARRATIVE.fullmatch(label):
            admin |= bool(ADMIN.search(label))
            continue
        if not note.get("content"):
            continue
        markup = re.sub(r"<br\s*/?>|</p>|\r?\n", "\n", note["content"], flags=re.I)
        for block in markup.split("\n"):
            value = clean(block)
            if not value:
                continue
            if ADMIN_BLOCK.search(value):
                admin = True
                continue
            normalized = value.casefold()
            if normalized in seen:
                repeated = True
                continue
            seen.add(normalized)
            retained.append([label, value])
    return retained, repeated, admin


EXCLUDED_COLLECTIONS = {value.casefold() for value in DOCUMENT["excluded_collections"]}
DOCUMENT_TYPES = set(DOCUMENT["document_types"])
DOCUMENT_OVERRIDES = set(DOCUMENT["document_exact_type_overrides"])
EXCLUDED_TITLE = re.compile(DOCUMENT["excluded_title_pattern"], re.I)


def classify(title, types, topics, sets, makers, narrative):
    matches = {}
    evidence = {}
    lower_sets = {value.casefold() for value in sets}
    for collection in sets:
        for sub in COLLECTIONS.get(collection.casefold(), ()):
            evidence.setdefault(sub, {})["exact_collection"] = collection
        for sub in RULES["collection_context"].get(collection, ()):
            matches.setdefault(sub, {})["collection"] = ("context", collection)
    for field, values in zip(STRUCTURAL, ([title], types, topics, sets, [name for _, name in makers])):
        for sub, strength, term in vocabulary(values):
            hits = matches.setdefault(sub, {})
            if field not in hits or (hits[field][0] == "context" and strength == "specific"):
                hits[field] = (strength, term)
    if not matches and not evidence:
        return {}, None
    lower_types = {value.lower().strip(". ") for value in types}
    if ((lower_types & DOCUMENT_TYPES or lower_sets & EXCLUDED_COLLECTIONS or EXCLUDED_TITLE.search(title))
            and not lower_types & DOCUMENT_OVERRIDES):
        return {}, "document_or_generalist_series"
    narrative_hits = {sub: term for sub, strength, term in vocabulary([narrative[:1800]])
                      if strength == "specific" and sub in matches}
    for sub, hits in matches.items():
        structural = {"title", "type"}.intersection(hits)
        specific = {field for field, (strength, _) in hits.items() if strength == "specific"}
        corroborated_topic = "topic" in specific and (structural or "collection" in hits or "maker" in specific)
        corroborated_context = structural and (sub in narrative_hits or {"collection", "topic"} <= hits.keys())
        if structural.intersection(specific) or corroborated_topic or corroborated_context:
            if sub in narrative_hits:
                hits["narrative"] = ("specific", narrative_hits[sub])
            evidence.setdefault(sub, {}).update(hits)
    return evidence, None if evidence else "uncorroborated"


def url(value):
    return value if isinstance(value, str) and LINK.match(value) else None


def media(descriptive):
    photos, models = {}, {}
    rights = Counter()
    ambiguous = 0
    catalogued = False
    for item in (descriptive.get("online_media") or {}).get("media", []):
        kind = (item.get("type") or "").casefold()
        if kind != "images" and not kind.startswith("3d"):
            continue
        catalogued |= kind == "images"
        access = (item.get("usage") or {}).get("access") or "missing"
        rights[f"{kind}|{access}"] += 1
        if access.casefold().strip() != "cc0":
            continue
        content = url(item.get("content"))
        thumbnail = url(item.get("thumbnail"))
        resources = [resource for resource in item.get("resources", []) if url(resource.get("url"))]
        if not (content or resources or thumbnail):
            continue
        delivery = content or thumbnail or resources[0]["url"]
        ids_id = item.get("idsId") or (parse_qs(urlsplit(delivery).query).get("id") or [None])[0]
        key = ids_id or item.get("id") or item.get("guid") or delivery
        if kind == "images" and any(NONPHOTO.search(item.get(field) or "")
                                    for field in ("altTextAccessibility", "extDescrAccessibility", "caption", "title")):
            ambiguous += 1
            continue
        target = photos if kind == "images" else models
        if key not in target:
            target[key] = {"key": key, "type": item.get("type"), "access": access,
                           "url": delivery, "content": content, "thumbnail": thumbnail,
                           "width": item.get("width"), "height": item.get("height"),
                           "resources": [[resource.get("label"), resource["url"], resource.get("width"), resource.get("height")]
                                         for resource in resources]}
    return list(photos.values()), list(models.values()), rights, ambiguous, catalogued


def words_bucket(n):
    if n == 0:
        return "words_0"
    if n < 40:
        return "words_1_39"
    if n < 120:
        return "words_40_119"
    return "words_120_299" if n < 300 else "words_300_plus"


def dimensions(media_item):
    return [value for value in (media_item["width"], media_item["height"]) if isinstance(value, int)]


def has_variants(media_item):
    variants = [row for row in media_item["resources"] if row[0] or row[2] or row[3]]
    return len({row[1] for row in variants}) >= 2 and len({(row[0], row[2], row[3]) for row in variants}) >= 2


def raw_record(record, unit, source_key, offset):
    if record.get("unitCode") != unit:
        raise ValueError(f"Unexpected unit in {source_key}: {record.get('unitCode')}")
    free, indexed, desc, title, types, topics, sets, names, makers = structured(record)
    native = desc.get("record_ID") or ""
    ark = url(desc.get("guid"))
    record_link = url(desc.get("record_link"))
    edan_url = record.get("url") or ""
    identity = bool(NATIVE.fullmatch(native) and title and (ark or record_link or edan_url.startswith("edanmdm:")))
    key = (native or edan_url or record.get("id") or f"{source_key}:{offset}").casefold()
    note_blocks, repeated, admin = extract_notes(free)
    narrative = "\n".join(value for _, value in note_blocks)
    words = len(WORD.findall(narrative))
    date_fields = [[item.get("label", ""), clean(item["content"])] for item in free.get("date", []) if item.get("content")]
    dates = [[label, value] for label, value in date_fields if not DATE_ADMIN.search(label) and TIME.search(value)]
    indexed_dates = [value for value in indexed.get("date", []) if TIME.search(value)] if not dates else []
    physical = free_values(free, "physicalDescription")
    signals = {signal for signal, pattern in CONTEXT.items() if narrative and pattern.search(narrative)}
    photos, models, rights, explicit_nonphoto, catalogued = media(desc)
    metadata_access = (desc.get("metadata_usage") or {}).get("access") or "missing"
    cc0 = metadata_access.casefold().strip() == "cc0"
    normalized_title = " ".join(WORD.findall(title.casefold()))
    generic = not normalized_title or normalized_title in DOCUMENT["generic_titles"] or bool(UNKNOWN.fullmatch(title))
    type_text = "|".join([title, *types])
    nature = [name for name, pattern in NATURE.items() if pattern.search(type_text)]
    nature = [kind for kind in nature if kind != "physical_model" or "patent_model" not in nature]
    component_weak = "component" in nature and words < 40 and not signals.intersection(("purpose", "technical", "historical"))
    summary_repeat = any(narrative.count(value) > 1 for _, value in note_blocks if len(value) > 150) if len(note_blocks) > 1 else False
    evidence, excluded = classify(title, types, topics, sets, makers, narrative)
    useful_text = (words >= 40 and bool(signals or dates or makers or physical)) or (
        15 <= words < 40 and bool(signals.intersection(("historical", "purpose", "technical"))) and bool(dates or makers))
    ready = bool(identity and cc0)
    a = bool(evidence and ready and photos and not generic and (types or dates or makers or words))
    b = bool(evidence and ready and not generic and useful_text and not component_weak)
    c = a and b and words >= 120 and bool(signals) and sum(map(bool, (dates, makers, topics, physical))) >= 2
    properties = {
        "identity": identity, "metadata_cc0": cc0, "image_cc0": photos,
        "multiple_images_cc0": len(photos) > 1, "variants": any(map(has_variants, photos)),
        "full_image": any(item["content"] or item["resources"] for item in photos),
        "min_640_declared": any(len(dimensions(item)) == 2 and min(dimensions(item)) >= 640 for item in photos),
        "model_3d_cc0": models, "narrative": words, words_bucket(words): True,
        "date_useful": dates, "date_index_only": indexed_dates, "date_field_unparsed": bool(date_fields and not dates),
        "maker_inventor": makers, "physical": physical, "topic": topics,
        "generic_title": generic, "admin_note": admin, "repeated_note": repeated,
        "possible_shared_summary": summary_repeat, "component_without_context": component_weak,
        "identity_and_metadata_cc0": ready, "photo_narrative": photos and words,
        "photo_narrative_40": photos and words >= 40, "photo_narrative_120": photos and words >= 120,
        "ready_photo_narrative_40": ready and photos and words >= 40,
        "ready_photo_narrative_120": ready and photos and words >= 120,
        "A": a, "B": b, "B_with_photo": b and bool(photos), "B_without_photo": b and not photos, "C": c,
        "image_cc0_explicit_nonphoto": explicit_nonphoto, "any_catalogued_image": catalogued,
        "image_cc0_thumb_only": bool(photos) and not any(item["content"] or item["resources"] for item in photos),
        **{signal: True for signal in signals},
    }
    bits = sum(BITS[label] for label, found in properties.items() if found)
    # Retain candidates and a fixed small comparison set of excluded rows.
    comparison = not evidence and int.from_bytes(hashlib.blake2s(key.encode(), digest_size=2).digest()) % (53 if photos else 503) == 0
    normalized = None
    if evidence or comparison:
        normalized = {
            "id": native, "edan_id": record.get("id"), "edan_url": edan_url, "unit": unit,
            "source": record_link or ark or f"https://www.si.edu/object/{edan_url}",
            "ark": ark, "source_shard": BUCKET + source_key, "source_offset": offset,
            "title": title, "title_key": normalized_title, "types": types, "topics": topics,
            "sets": sets, "makers": makers, "names": names, "dates": date_fields,
            "indexed_dates": indexed_dates, "places": distinct(free_values(free, "place") or indexed.get("place", [])),
            "physical": physical, "notes": note_blocks, "words": words,
            "metadata_access": metadata_access, "photos": photos, "models": models,
            "nature": nature, "themes": sorted({SUBTHEME_THEME[sub] for sub in evidence}),
            "evidence": evidence, "exclusion": excluded or ("no_thematic_signal" if not evidence else None),
            "flags": [label for label, found in properties.items() if found],
        }
    return (unit, key, ark, record.get("hash"), bits, int(bool(evidence)),
            json.dumps(normalized, ensure_ascii=False, separators=(",", ":")) if normalized else None,
            excluded), rights


def read_shard(entry):
    path = filename(entry)
    digest = hashlib.md5()
    rows = []
    rights = Counter()
    offset = 0
    blanks = 0
    with path.open("rb") as stream:
        for line in stream:
            digest.update(line)
            if line.strip():
                try:
                    row, item_rights = raw_record(loads(line), entry["unit"], entry["key"], offset)
                except Exception as error:
                    raise RuntimeError(f"{entry['key']} at byte {offset}: {error}") from error
                rows.append(row)
                rights.update(item_rights)
            else:
                blanks += 1
            offset += len(line)
    if offset != entry["bytes"] or digest.hexdigest() != entry["etag"].strip('"'):
        raise ValueError(f"Size or ETag mismatch: {path.name}")
    return entry["key"], offset, rows, blanks, dict(rights)


SCHEMA = """
CREATE TABLE IF NOT EXISTS provenance (rules_sha256 TEXT PRIMARY KEY, code_sha256 TEXT);
CREATE TABLE IF NOT EXISTS shards (key TEXT PRIMARY KEY, bytes INTEGER, lines INTEGER,
    blanks INTEGER, rights TEXT, duplicate_rows INTEGER, identical_hash_rows INTEGER, etag TEXT);
CREATE TABLE IF NOT EXISTS records (unit TEXT, key TEXT, ark TEXT, upstream_hash TEXT,
    bits INTEGER, relevant INTEGER, payload TEXT, exclusion TEXT, PRIMARY KEY (unit, key)) WITHOUT ROWID;
"""


def ingest(db, result, etag):
    shard, size, rows, blanks, rights = result
    duplicates = identical = 0
    with db:
        for row in rows:
            if db.execute("INSERT OR IGNORE INTO records VALUES (?,?,?,?,?,?,?,?)", row).rowcount:
                continue
            duplicates += 1
            unit, key, _, fingerprint, *_ = row
            existing = db.execute("SELECT upstream_hash FROM records WHERE unit=? AND key=?", (unit, key)).fetchone()
            identical += bool(fingerprint and existing[0] == fingerprint)
        db.execute("INSERT INTO shards VALUES (?,?,?,?,?,?,?,?)",
                   (shard, size, len(rows), blanks, json.dumps(rights), duplicates, identical, etag))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--workers", type=int, default=4)
    parser.add_argument("--pilot", action="store_true", help="Eight fixed hex prefixes per unit, in a separate database")
    args = parser.parse_args()
    entries_s3 = json.loads((CACHE / "snapshot.json").read_text())
    if args.pilot:
        entries_s3 = [entry for entry in entries_s3 if Path(entry["key"]).stem in {"00", "01", "0a", "1f", "3e", "8c", "a0", "ff"}]
    db_path = CACHE / ("pilot.sqlite" if args.pilot else "analysis.sqlite")
    with sqlite3.connect(db_path) as db:
        db.execute("PRAGMA cache_size=-32768")
        db.executescript(SCHEMA)
        hashes = (hashlib.sha256(RULES_PATH.read_bytes()).hexdigest(),
                  hashlib.sha256(Path(__file__).read_bytes()).hexdigest())
        if db.execute("SELECT * FROM provenance").fetchone() not in (None, hashes):
            parser.error(f"Rules or code changed. Use a fresh cache database instead of {db_path}.")
        with db:
            db.execute("INSERT OR IGNORE INTO provenance VALUES (?,?)", hashes)
        done = dict(db.execute("SELECT key, etag FROM shards"))
        pinned = {entry["key"]: entry["etag"] for entry in entries_s3}
        if any(pinned.get(key) != etag for key, etag in done.items()):
            parser.error("SQLite checkpoint does not match the pinned snapshot.")
        pending = [entry for entry in entries_s3 if entry["key"] not in done]
        start = time.monotonic()
        with ProcessPoolExecutor(max_workers=args.workers) as executor:
            batch = max(1, args.workers * 2)
            for pos in range(0, len(pending), batch):
                current = pending[pos:pos + batch]
                for entry, result in zip(current, executor.map(read_shard, current)):
                    ingest(db, result, entry["etag"])
                if (pos // batch) % 4 == 0 or pos + batch >= len(pending):
                    print(f"{len(done) + pos + len(current)}/{len(entries_s3)} shards; {time.monotonic() - start:.1f}s", flush=True)


if __name__ == "__main__":
    main()
