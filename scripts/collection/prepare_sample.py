"""Prepare the local collection candidate from reviewed inputs and read-only research caches."""
import argparse
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
import hashlib
import io
import json
import math
from pathlib import Path
import re
import sqlite3
import struct
import sys
import unicodedata
from urllib.error import HTTPError
from urllib.parse import urlparse
from urllib.request import urlopen

from PIL import Image, ImageOps

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
RESEARCH = ROOT / "research"
EVALUATION = RESEARCH / "retrieval-evaluation"
sys.path.insert(0, str(EVALUATION))
# This entry point only reads the frozen representation. It does not import the API client.
from prepare import CC0, DM_DOI, digest, http_source, json_lines, parts

WORK = HERE / ".cache"
PUBLIC = ROOT / "web/public"
PROTOTYPE = ROOT / "prototype"
EXPANSION = RESEARCH / "collection-expansion"
SMITHSONIAN = RESEARCH / "smithsonian"
BY_SA = "https://creativecommons.org/licenses/by-sa/4.0/"
LICENSES = {"CC0": CC0, "CC BY-SA 4.0": BY_SA}
LOCALES = ("en", "it", "pt-br")
MODEL = "text-embedding-3-large"
DIMENSIONS = 1536
TEXT_VERSION = "edan-lido-complete-v1"
RULES_VERSION = "local-sample-v1"
PROJECTION_VERSION = "museum-presentation-v1"
SNAPSHOTS = {"si": "smithsonian-edan-2026-11-30", "dm": DM_DOI}
THEMES = dict(zip(
    ("astronomia_espaco", "fisica_instrumentos", "medicina_biologia", "comunicacao",
     "computacao_matematica", "transportes_aviacao", "navegacao_tempo", "energia_industria"),
    ("space", "physics", "medicine", "communication", "computing", "transport", "navigation", "energy"),
))
INSTITUTIONS = (
    ("smithsonian", "SI", "Smithsonian Institution", None, "https://www.si.edu/"),
    ("smithsonian:nasm", "NASM", "National Air and Space Museum", "smithsonian", "https://airandspace.si.edu/"),
    ("smithsonian:nmah", "NMAH", "National Museum of American History", "smithsonian", "https://americanhistory.si.edu/"),
    ("deutsches-museum", "DM", "Deutsches Museum", None, "https://digital.deutsches-museum.de/"),
)
EVIDENCE = {
    "si:nmah_1145418": "A distinct Leica Model A specimen with catalog context for the camera type.",
    "si:nmah_1068055": "Complementary sewing-machine context for the industrial collection.",
    "si:nasm_A19700318010": "Context on Lunar Orbiter hardware and the spacecraft mock-up.",
    "dm:583734": "Complementary camera metadata for the communication collection.",
    "dm:584140": "Context on a meteorological rocket and its atmospheric instruments.",
    "dm:667138": "Context on a power plant and its connection to the grid.",
}
EXCLUSIONS = {
    "si:nmah_734498": "The prototype uses the same group photograph for the syringe and the vaccine. The sample retains the vaccine record.",
    "dm:597462": "The curated Réaumur thermometer image probes returned HTTP 404.",
}
DM_NATURE = {"Original": "original", "Nachbildung": "replica", "Modell": "model", "Prototyp": "prototype"}
DM_REPLICA_DATES = {"715691": None, "707236": None}
ALT_VIEW = {
    "en": "Alternate photographic view of {title}.",
    "it": "Vista fotografica alternativa di questo oggetto ({title}).",
    "pt-br": "Vista fotográfica alternativa deste objeto ({title}).",
}


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


def encode(value):
    return json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":"), allow_nan=False)


def write(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_suffix(path.suffix + ".tmp")
    temporary.write_bytes(data)
    temporary.replace(path)


def sha(data):
    return hashlib.sha256(data).hexdigest()


def require(condition, message):
    if not condition:
        raise ValueError(message)


def licensed_url(url, hosts):
    parsed = urlparse(url)
    return parsed.scheme == "https" and parsed.hostname in hosts


def selected_sources(museum, ids):
    source = (EXPANSION / ".cache/dm-records.jsonl" if museum == "dm"
              else RESEARCH / "collection-sizing/.cache/candidates.jsonl")
    found = {row["id"]: row for row in json_lines(source) if row["id"] in ids}
    require(ids == found.keys(), f"Missing {museum} source records: {sorted(ids - found.keys())}")
    return found


def localized_dm(row, edition):
    presentation = {locale: dict(zip(("title", "summary", "date", "alt"), edition[locale])) for locale in LOCALES}
    production = next((date for date in row["dates"] if date["role"] == "Production"), None)
    period = None
    if production and all(re.fullmatch(r"[0-9]{4}", production[field]) for field in ("earliest", "latest")):
        period = [int(production["earliest"]), int(production["latest"]), "production"]
    return {
        **edition, "presentations": presentation,
        "nature": next((DM_NATURE[nature] for nature in row["nature"] if nature in DM_NATURE), None),
        "period": edition.get("period", DM_REPLICA_DATES.get(row["id"], period)),
    }


def embedding(cache, text_sha):
    hit = cache.execute(
        "SELECT vector FROM embeddings WHERE model=? AND dim=? AND hash=? AND origin='api'",
        (MODEL, DIMENSIONS, text_sha),
    ).fetchone()
    if not hit:
        return None
    blob, = hit
    require(len(blob) == DIMENSIONS * 4, f"Unexpected vector length for {text_sha}.")
    vector = list(struct.unpack(f"<{DIMENSIONS}f", blob))
    require(all(math.isfinite(value) for value in vector) and any(vector), f"Invalid vector for {text_sha}.")
    return vector


def normalize(museum, row, reviewed, record_key, trial, curated, evidence):
    german = museum == "dm"
    institution_id = "deutsches-museum" if german else f"smithsonian:{row['unit'].lower()}"
    record_id = f"{institution_id.split(':')[0]}:{row['id']}"
    if german:
        require(row["language"] == "de" and row["metadata_license"] == BY_SA and row["metadata_credit"],
                f"Unverified LIDO metadata rights for {record_key}.")
        inventory = row["inventory"]
        locator = f"{DM_DOI}#{row['archive_member']}"
        credit = f"Deutsches Museum, Deutsches Museum Object Collection Metadata, 2026Q2 ({row['metadata_credit']})"
        source_types = row["nature"] or [row["classification"]]
    else:
        require(row["metadata_access"] == "CC0", f"Unverified EDAN metadata rights for {record_key}.")
        identifiers = curated.get("catalog_evidence", {}).get("identifiers", [])
        inventory = next((item["content"] for item in identifiers if item["label"] in ("Inventory Number", "ID Number")), None)
        locator = f"{row['source_shard']}#byte={row['source_offset']}"
        credit = "; ".join(item["content"] for item in curated.get("catalog_evidence", {}).get("credit_line", []))
        source_types = row["types"]
    role = "visual" if reviewed else "evidence_only"
    require("A" in row["flags"] if reviewed else trial and trial["mode"] == "text", f"Ineligible role for {record_key}.")
    primary = reviewed["category"] if reviewed else THEMES[trial["theme"]]
    categories = [primary, *(THEMES[theme] for theme in row["themes"] if THEMES[theme] != primary)]
    source_url = http_source(row["source"])
    require(urlparse(source_url).scheme == "https", f"Invalid record URL for {record_key}.")
    document = parts(row, museum)
    text_sha = digest(document["text"])
    license_code = "CC BY-SA 4.0" if german else "CC0"
    snapshot = SNAPSHOTS[museum]
    revision_hash = digest(encode([TEXT_VERSION, snapshot, row, curated]))
    revision_id = f"{record_id}:{revision_hash}"
    revision = dict(id=revision_id, record_id=record_id, revision_hash=revision_hash,
                    original_language="de" if german else "en", raw_locator=locator, source_snapshot=snapshot,
                    original_text=document["text"], original_fields={"projection": row, "curated_evidence": curated,
                         "sections": document["sections"]}, citation_url=source_url, credit=credit or None,
                    license_code=license_code, license_url=LICENSES[license_code],
                    transformations=["Source field projection", "Canonical text normalization"],
                    text_sha256=text_sha, embedding_text_version=TEXT_VERSION)
    period = reviewed["period"] if reviewed else None
    entry = dict(record_id=record_id, source_revision_id=revision_id, role=role,
                 source_type=" / ".join(filter(None, source_types)) or None,
                 nature=reviewed["nature"] if reviewed else None,
                 series=trial["series"] if trial else None,
                 period_start_year=period[0] if period else None, period_end_year=period[1] if period else None,
                 period_role=period[2] if period else None, primary_category_id=primary,
                 feature_rank=reviewed.get("feature") if reviewed else None)
    return {
        "source_key": record_key,
        "reason": evidence if not reviewed else
                  "Reviewed Deutsches Museum selection" if german else "Approved Smithsonian prototype selection",
        "record": dict(id=record_id, institution_id=institution_id, source_record_id=row["id"],
                       inventory_id=inventory, persistent_url=source_url),
        "revision": revision, "entry": entry, "categories": categories, "presentations": [], "terms": [], "media": [],
        "frozen_hash": trial["text_sha256"] if trial else None,
    }


def search_term(value):
    value = unicodedata.normalize("NFKD", value).lower()
    value = "".join(char for char in value if not unicodedata.combining(char))
    return " ".join(re.sub(r"[^a-z0-9]+", " ", value).split())


def prepare_presentations(item, reviewed, row):
    record = item["record"]
    record_id = record["id"]
    german = item["revision"]["original_language"] == "de"
    version = "m1-manual" if german else "approved-prototype-m1"
    for locale, fields in reviewed["presentations"].items():
        require(set(fields) == {"title", "summary", "date", "alt"} and all(
            isinstance(value, str) and value.strip() for value in fields.values()),
            f"Incomplete {locale} presentation for {record_id}.")
        item["presentations"].append(dict(
            record_id=record_id, locale=locale, title=fields["title"], summary=fields["summary"],
            technical_fields={"date": fields["date"]}, translation_version=version,
            field_provenance={
                "revision": item["revision"]["id"], "title": "catalog title",
                "summary": "catalog notes and documented fields", "date": "catalog date or dated narrative",
                "alt": "reviewed photograph", "method": version,
            }, adaptation_license=item["revision"]["license_code"],
        ))
    terms = [("identifier", None, value) for value in (record_id, record["source_record_id"], record["inventory_id"])]
    terms += [("title", p["locale"], p["title"]) for p in item["presentations"]]
    terms += [("title", None, row["title"]), ("alias", None, reviewed.get("aliases"))]
    for kind, locale, value in terms:
        if value and (normalized := search_term(value)):
            item["terms"].append(dict(record_id=record_id, term_type=kind, locale=locale,
                                      literal=value, normalized_term=normalized))


def variant(asset_id, name, data):
    with Image.open(io.BytesIO(data)) as photo:
        photo.load()
        require(photo.format == "WEBP", f"Invalid WebP derivative for {asset_id}.")
        width, height = photo.size
    checksum = sha(data)
    key = f"catalog-media/{digest(asset_id)[:16]}-{checksum}-{name}.webp"
    path = PUBLIC / key
    if not path.exists() or sha(path.read_bytes()) != checksum:
        write(path, data)
    return dict(asset_id=asset_id, variant=name, public_key=key, byte_size=len(data),
                width=width, height=height, format="webp", sha256=checksum)


def media_item(item, source_id, original_url, source_version, credit, license_code, evidence, position,
               prepared, alts, transformations):
    institution_id = item["record"]["institution_id"]
    checksum = sha(prepared[0][1]) if prepared else None
    version = digest(encode([source_version, credit, license_code, transformations,
                             [sha(data) for _, data in prepared]]))
    asset_id = f"{institution_id}:media:{source_id}:{version[:24]}"
    variants = [variant(asset_id, name, data) for name, data in prepared]
    large = variants[0] if variants else {}
    return {
        "asset": dict(id=asset_id, original_url=original_url, institution_id=institution_id,
                      credit=credit, license_code=license_code, license_url=LICENSES[license_code],
                      license_evidence={"resource_id": source_id, **evidence}, source_version=source_version,
                      checksum=checksum, width=large.get("width"), height=large.get("height"),
                      kind="image" if variants else "external_3d", transformations=transformations),
        "variants": variants,
        "link": dict(record_id=item["record"]["id"], asset_id=asset_id, position=position, is_cover=position == 1),
        "alts": [dict(record_id=item["record"]["id"], asset_id=asset_id, locale=locale, alt_text=text)
                 for locale, text in alts.items()],
    }


def smithsonian_media(item, prototype, reviewed, row, curator):
    photos = {photo["key"]: photo for photo in row["photos"]}
    results = []
    for position, photo in enumerate([prototype["image"], *prototype["extra"]], 1):
        ids_id = photo["idsId"]
        source = photos.get(ids_id)
        require(source and source["access"] == photo["rights"] == "CC0",
                f"Unverified Smithsonian asset {ids_id}.")
        original_url = source["url"]
        require(licensed_url(original_url, {"ids.si.edu"}), f"Unexpected Smithsonian photo URL: {original_url}")
        stem = PROTOTYPE / "public/photos" / photo["file"]
        data = [("large", stem.with_name(stem.name + "-large.webp").read_bytes()),
                ("compact", stem.with_suffix(".webp").read_bytes())]
        alts = {locale: fields["alt"] if position == 1 else ALT_VIEW[locale].format(title=fields["title"])
                for locale, fields in reviewed["presentations"].items()}
        results.append(media_item(
            item, photo["mediaId"], original_url, "approved-prototype", "Smithsonian " + next(
                row[2] for row in INSTITUTIONS if row[0] == item["record"]["institution_id"]),
            "CC0", {"field": photo["rightsField"], "value": "CC0", "ids_id": ids_id},
            position, data, alts, ["Museum IDS size derivative", "Proportional resize", "WebP encoding"],
        ))
    if model := curator.get("model_3d"):
        url = model["viewer_url"]
        require(prototype["viewer"] == url and licensed_url(url, {"3d-api.si.edu"})
                and model["viewer_http_status"] == 200 and model["file_signature"] == "glTF"
                and any(source["key"] == model["media_id"] and source["access"] == model["rights"] == "CC0"
                        and source["url"] == url for source in row["models"]), f"Unverified 3D viewer: {url}")
        results.append(media_item(
            item, model["media_id"], url, "smithsonian-curated-2026-12-04", "Smithsonian 3D Digitization",
            "CC0", {"field": model["rights_field"], "value": "CC0", "viewer_http_status": 200,
                    "file_signature": model["file_signature"], "file_url": model["file_url"]},
            len(results) + 1, [], {}, [],
        ))
    return results


def german_media(item, row, reviewed, candidate, fetch_media):
    image = candidate["image"]
    original = next(asset for asset in row["assets"] if asset["type"] == "image" and asset["url"] == image["asset_id"])
    require(original["open"] and original["license"] == image["license_id"] == "CC BY-SA 4.0"
            and original["credit"] == image["credit"] and image["license_url"] == BY_SA
            and licensed_url(original["url"], {"media.deutsches-museum.de"})
            and licensed_url(image["url"], {"media.deutsches-museum.de"}), f"Unverified LIDO media: {row['id']}")
    preview = EXPANSION / ".cache/previews" / f"dm-{row['inventory']}.jpg"
    download_url = image["url"].replace("!760,680", "!1600,1600")
    download = WORK / "downloads" / f"{digest(download_url)}.jpg"
    if fetch_media and not download.exists():
        try:
            with urlopen(download_url, timeout=20) as response:
                require(licensed_url(response.url, {"media.deutsches-museum.de"}), "Unexpected image redirect.")
                data = response.read(12_000_001)
        except HTTPError as error:
            if error.code not in (400, 404) or not preview.is_file():
                raise
            print(f"IIIF returned HTTP {error.code} for {row['inventory']}. Using its verified research preview.")
        else:
            require(len(data) <= 12_000_000, f"Image response too large: {download_url}")
            with Image.open(io.BytesIO(data)) as photo:
                photo.load()
            write(download, data)
    path, input_url = (download, download_url) if download.exists() else (preview, image["url"])
    data = path.read_bytes()
    variants = []
    with Image.open(io.BytesIO(data)) as source:
        photo = ImageOps.exif_transpose(source)
        icc_profile = photo.info.get("icc_profile")
        for name, size, quality in (("large", 1600, 87), ("compact", 640, 83)):
            resized = photo.copy()
            resized.thumbnail((size, size), Image.Resampling.LANCZOS)
            output = io.BytesIO()
            resized.save(output, "WEBP", quality=quality, icc_profile=icc_profile)
            variants.append((name, output.getvalue()))
    return [media_item(
        item, original["url"].rsplit("/", 1)[-1], original["url"], DM_DOI, original["credit"],
        "CC BY-SA 4.0", {**candidate["rights_evidence"], "value": original["license"],
                        "rights_holder": original["holder"], "input_url": input_url, "input_sha256": sha(data)},
        1, variants, {locale: reviewed["presentations"][locale]["alt"] for locale in LOCALES},
        ["Uncropped museum IIIF derivative", "Proportional resize", "WebP encoding"],
    )]


def prepare(fetch_media, development):
    si_input = read(HERE / "smithsonian-presentations.json")
    dm_input = read(HERE / "deutsches-museum-presentations.json")
    evidence = dict(EVIDENCE)
    if development:
        dm_input.update(read(HERE / "development-presentations.json"))
        evidence.update(read(HERE / "development-evidence.json"))
    prototype = {row["id"]: row for row in read(PROTOTYPE / "src/data/catalog.json")}
    si_curated = {row["record_id"]: row for row in read(SMITHSONIAN / "curated-objects.json")["objects"]}
    dm_curated = {row["original_id"]: row for row in read(EXPANSION / "curated-objects.json")["records"]
                  if row["id"].startswith("dm:")}
    trial = {row["id"]: row for row in json_lines(EVALUATION / "corpus-manifest.jsonl")}
    sources = {
        "si": selected_sources("si", set(si_input["objects"]) | {key[3:] for key in evidence if key.startswith("si:")}),
        "dm": selected_sources("dm", set(dm_input) | {key[3:] for key in evidence if key.startswith("dm:")}),
    }
    items = []
    vectors = {}
    pending_media = []
    with sqlite3.connect(f"{(EVALUATION / '.cache/embeddings.sqlite').as_uri()}?mode=ro", uri=True) as cache:
        for museum, rows in sources.items():
            for source_id, row in sorted(rows.items()):
                key = f"{museum}:{source_id}"
                reviewed = (localized_dm(row, dm_input[source_id]) if source_id in dm_input else
                            si_input["objects"].get(source_id))
                curated = si_curated.get(source_id, {}) if museum == "si" else {}
                item = normalize(museum, row, reviewed, key, trial.get(key), curated, evidence.get(key))
                items.append(item)
                text_sha = item["revision"]["text_sha256"]
                vector = embedding(cache, text_sha)
                item["embedding_reused"] = vector is not None
                if vector is not None:
                    vectors[text_sha] = vector
                if reviewed:
                    require(set(reviewed["presentations"]) == set(LOCALES), f"Missing locale: {key}")
                    prepare_presentations(item, reviewed, row)
                    if museum == "si":
                        item["media"] = smithsonian_media(item, prototype[source_id], reviewed, row, curated)
                    else:
                        pending_media.append((item, row, reviewed, dm_curated[source_id], fetch_media))
    with ThreadPoolExecutor(max_workers=4) as workers:
        for args, result in zip(pending_media, workers.map(lambda args: german_media(*args), pending_media)):
            args[0]["media"] = result
    visual = [item for item in items if item["entry"]["role"] == "visual"]
    require(set(item["entry"]["primary_category_id"] for item in visual) == set(THEMES.values()),
            "The sample must cover all eight primary categories.")
    package = {
        "snapshots": SNAPSHOTS, "rules_version": "local-development-v1" if development else RULES_VERSION,
        "projection_version": PROJECTION_VERSION,
        "embedding": {"model": MODEL, "dimensions": DIMENSIONS, "dtype": "float32", "distance": "cosine",
                      "text_version": TEXT_VERSION, "origin": "api"},
        "institutions": [dict(zip(("id", "code", "official_name", "parent_id", "url"), institution))
                         for institution in INSTITUTIONS],
        "categories": si_input["categories"], "records": items, "vectors": vectors, "exclusions": EXCLUSIONS,
    }
    path = WORK / ("development.json" if development else "candidate.json")
    payload = (encode(package) + "\n").encode()
    write(path, payload)
    counts = Counter((item["entry"]["role"], "reused" if item["embedding_reused"] else "missing") for item in items)
    print(f"Prepared {path.relative_to(ROOT)} (local-{sha(payload)[:16]}).")
    for (role, status), count in sorted(counts.items()):
        print(f"{role}: {count} vectors {status}")
    for item in items:
        if not item["embedding_reused"]:
            print(f"  No exact cached vector: {item['source_key']}")
    print(f"Photo variants: {sum(len(media['variants']) for item in items for media in item['media'])}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--fetch-media", action="store_true", help="Fetch only selected German IIIF photos missing from the local cache.")
    parser.add_argument("--development", action="store_true", help="Include the reviewed development additions alongside the unchanged sample.")
    args = parser.parse_args()
    prepare(args.fetch_media, args.development)
