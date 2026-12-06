"""Screen the frozen collection, prepare scoped label facts, and assemble a local release."""
import argparse
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
import io
from pathlib import Path
import re
import sqlite3
from urllib.error import HTTPError, URLError
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit
from urllib.request import Request, urlopen

from PIL import Image, ImageOps, ImageStat

from paid_prepare import Ledger, job_key, presentation_identity, require_pilot_review, translation_job
from prepare_sample import (
    BY_SA, DM_DOI, DM_NATURE, EVALUATION, LICENSES, LOCALES, PUBLIC, SNAPSHOTS, THEMES, WORK,
    digest, embedding, encode, json_lines, licensed_url, media_item, normalize, prepare_presentations,
    read, selected_sources, sha, write,
)

ACTIVE_SAMPLE = WORK / "development-indexed.json"
CACHE = WORK / "expansion"
MANIFEST = EVALUATION / "corpus-manifest.jsonl"
SCREENING = CACHE / "screened.json"
FACTS = CACHE / "facts.json"
EXCLUDED = CACHE / "excluded.json"
PHOTOS = CACHE / "photos"
VARIANTS = CACHE / "variants"
RELEASE = WORK / "expanded.json"
HOSTS = {"si": "ids.si.edu", "dm": "media.deutsches-museum.de"}
SI_NATURE = {"patent_model": "patent_model", "physical_model": "model", "prototype": "prototype",
             "replica": "replica", "reproduction": "replica"}
REPRESENTATION = re.compile(r"\b(?:replica|replicas|reproduction|reproductions|model of|scale model|"
                            r"patent model|nachbildung|replik|modell|kopie|diorama|mock[- ]?up)\b", re.I)


def base_and_candidates():
    base = read(ACTIVE_SAMPLE)
    existing = {row["source_key"] for row in base["records"]}
    rows = [row for row in json_lines(MANIFEST)
            if row["mode"] == "visual" and row["id"] not in existing and row["id"] not in base["exclusions"]]
    return base, rows


def source_photo(entry, row):
    museum = entry["id"][:2]
    selected = entry["photo"]
    if museum == "dm":
        photo = next((asset for asset in row["assets"] if asset["type"] == "image" and asset["open"]
                      and asset["url"] == selected["url"]), None)
        if not photo or photo["license"] != "CC BY-SA 4.0" or not photo["credit"] or not photo["holder"]:
            raise ValueError("Missing or conflicting LIDO photo rights")
        return {
            "id": photo["url"].rsplit("/", 1)[-1], "url": photo["url"], "credit": photo["credit"],
            "license": photo["license"], "evidence": {
                "field": "administrativeMetadata/resourceWrap/resourceSet/rightsResource/creditLine",
                "archive_member": row["archive_member"], "doi": DM_DOI, "rights_holder": photo["holder"],
            },
        }
    photo = next((asset for asset in row["photos"] if asset["key"] == selected["id"]), None)
    if not photo or photo["access"] != "CC0" or selected["license"] != "CC0":
        raise ValueError("Missing or conflicting Smithsonian photo rights")
    return {
        "id": photo["key"], "url": photo["url"], "license": "CC0",
        "credit": f"Smithsonian Institution · {row['unit']}",
        "evidence": {"field": "content.descriptiveNonRepeating.online_media.media[].usage.access",
                     "source_shard": row["source_shard"], "source_offset": row["source_offset"]},
    }


def image_urls(museum, url):
    if not licensed_url(url, {HOSTS[museum]}):
        raise ValueError("Photograph URL outside the approved museum host")
    if museum == "dm":
        if "/id/" not in url:
            raise ValueError("Unexpected LIDO media identifier")
        service = url.replace("/id/", "/iiif/3/", 1)
        return [f"{service}/full/!{size}/0/default.jpg" for size in ("1200,1200", "760,680")]
    parts = urlsplit(url)
    query = [(key, value) for key, value in parse_qsl(parts.query) if key != "max"]
    if parts.query:
        return [urlunsplit(parts._replace(query=urlencode([*query, ("max", "1200")])))]
    return [url.rstrip("/") + "/1200", url]


def read_photo(museum, source):
    for index, url in enumerate(urls := image_urls(museum, source["url"])):
        path = PHOTOS / f"{digest(url)}.jpg"
        try:
            if path.exists():
                data = path.read_bytes()
            else:
                request = Request(url, headers={"User-Agent": "MuseumLens local collection preparation"})
                with urlopen(request, timeout=12) as result:
                    if not licensed_url(result.url, {HOSTS[museum]}) or not result.headers.get("Content-Type", "").startswith("image/"):
                        raise ValueError("Museum endpoint did not return an image from its approved host")
                    data = result.read(4_000_001)
                if len(data) > 4_000_000:
                    raise ValueError("Museum derivative exceeds the photo size limit")
            with Image.open(io.BytesIO(data)) as photo:
                photo.load()
                width, height = photo.size
                sample = photo.convert("L")
                sample.thumbnail((64, 64))
                if min(width, height) < 160 or max(width, height) < 460:
                    raise ValueError("Photograph is too small")
                if ImageStat.Stat(sample).stddev[0] < 4:
                    raise ValueError("Photograph has negligible visual detail")
            if not path.exists():
                write(path, data)
            return {"url": url, "file": path.name, "sha256": sha(data), "width": width, "height": height}
        except HTTPError as error:
            if error.code not in (400, 404) or index + 1 == len(urls):
                raise ValueError(f"Museum photo HTTP {error.code}") from None
        except (URLError, TimeoutError, OSError) as error:
            raise ValueError(f"Museum photo unavailable or undecodable ({type(error).__name__})") from None
    raise ValueError("Museum photograph unavailable")


def sources_for(entries):
    return {museum: selected_sources(museum, {entry["original_id"] for entry in entries if entry["id"].startswith(museum + ":")})
            for museum in HOSTS}


def screen_photo(entry, row):
    museum = entry["id"][:2]
    if not row["title"].strip() or len(row["title"]) > 235:
        raise ValueError("Catalog title unsuitable for a short label")
    if entry["metadata_license"] != LICENSES["CC0" if museum == "si" else "CC BY-SA 4.0"]:
        raise ValueError("Metadata rights outside the release policy")
    if (museum == "si" and row["metadata_access"] != "CC0") or (
        museum == "dm" and (row["metadata_license"] != BY_SA or row["language"] != "de" or not row["metadata_credit"])
    ):
        raise ValueError("Source projection has missing or conflicting metadata rights")
    return source_photo(entry, row)


def screen():
    base, entries = base_and_candidates()
    sources = sources_for(entries)
    accepted, excluded = [], {}
    prior_urls = {media["asset"]["original_url"] for item in base["records"] for media in item["media"]}
    used_urls = set(prior_urls)
    work = []
    for entry in entries:
        museum = entry["id"][:2]
        row = sources[museum][entry["original_id"]]
        try:
            photo = screen_photo(entry, row)
            if photo["url"] in used_urls:
                raise ValueError("Source photograph is already assigned to another exhibited record")
            used_urls.add(photo["url"])
            work.append((museum, entry, photo))
        except ValueError as error:
            excluded[entry["id"]] = str(error)

    def download(job):
        museum, entry, photo = job
        try:
            return entry, photo, read_photo(museum, photo), None
        except ValueError as error:
            return entry, photo, None, str(error)

    # Keep at most eight requests in flight to each museum.
    with ThreadPoolExecutor(max_workers=8) as si_pool, ThreadPoolExecutor(max_workers=8) as dm_pool:
        futures = {museum: pool.map(download, (job for job in work if job[0] == museum))
                   for museum, pool in (("si", si_pool), ("dm", dm_pool))}
        checksums = set()
        for museum, photos in futures.items():
            for index, (entry, photo, local, error) in enumerate(photos, 1):
                key = entry["id"]
                if error:
                    excluded[key] = error
                elif local["sha256"] in checksums:
                    excluded[key] = "Duplicate decoded source delivery"
                else:
                    checksums.add(local["sha256"])
                    accepted.append({"entry": entry, "photo": photo, "local": local})
                if index % 100 == 0:
                    print(f"{museum} screened {index} photographs", flush=True)
    write(SCREENING, (encode(accepted) + "\n").encode())
    write(EXCLUDED, (encode(excluded) + "\n").encode())
    print(f"Accepted {len(accepted)} photographs and recorded {len(excluded)} exclusions.")


def nature_of(museum, row):
    kinds = DM_NATURE if museum == "dm" else SI_NATURE
    choices = {kinds[value] for value in row["nature"] if value in kinds}
    if len(choices) == 1:
        return choices.pop()
    return None


def catalog_date(museum, row, nature):
    # A model, replica or prototype may carry the referent's date in the same
    # source fields. Defer those dates unless a curator has scoped the event.
    if nature not in (None, "original") or REPRESENTATION.search(row["title"]):
        return "Date not established for the cataloged specimen", None, None
    if museum == "dm":
        candidates = [("manufacture", date["display"]) for date in row["dates"]
                      if date["role"] == "Production" and date["display"]]
    else:
        candidates = [("manufacture", value) for role, value in row["dates"]
                      if role.casefold().strip() in {"date made", "manufacture date", "date manufactured"}]
    dates = list(dict.fromkeys(candidates))
    if len(dates) != 1:
        return "Date not established for the cataloged specimen", None, None
    role, value = dates[0]
    value = value.strip()
    if len(value) > 64 or not re.fullmatch(r"[a-zA-Z0-9 .?~–—/,;()\[\]àöäü-]+", value):
        return "Date not established for the cataloged specimen", None, None
    years = [int(year) for year in re.findall(r"(?<!\d)([12]\d{3})(?!\d)", value)]
    if not years or len(years) > 2:
        return "Date not established for the cataloged specimen", None, None
    # Only map complete years to the browse facet. Keep qualified or shortened
    # ranges such as 'ca. 1840–45' as catalog text unless both years are explicit.
    period = None
    if re.fullmatch(r"[12]\d{3}(?:\s*[-–—]\s*[12]\d{3})?", value):
        period = [min(years), max(years), role]
    return f"Manufactured {value}", role, period


def prepare_entry(screened, row):
    entry = screened["entry"]
    museum = entry["id"][:2]
    nature = nature_of(museum, row)
    date, role, period = catalog_date(museum, row, nature)
    selection = {"category": THEMES[entry["theme"]], "nature": nature, "period": period}
    item = normalize(museum, row, selection, entry["id"], entry, {}, None)
    if item["revision"]["text_sha256"] != entry["text_sha256"]:
        raise ValueError(f"{entry['id']} differs from its frozen canonical hash")
    item["reason"] = "Frozen evaluation candidate with verified museum photo rights and local derivative"
    source = {"catalog_title": {"entity": "specimen", "role": "catalog title", "value": row["title"]}}
    if museum == "dm" and row["materials"]:
        materials = [value for value in row["materials"] if len(value) <= 64][:4]
        if materials:
            source["catalog_materials"] = {"entity": "specimen", "role": "cataloged materials", "value": materials}
    facts = {**presentation_identity(item), "subject": row["title"], "source": source, "display_date": date,
             "date_role": role, "cover_observation": None}
    return item, selection, facts


def prepare_facts():
    screened = read(SCREENING)
    sources = sources_for([row["entry"] for row in screened])
    facts = []
    excluded = read(EXCLUDED)
    with sqlite3.connect(f"{(EVALUATION / '.cache/embeddings.sqlite').as_uri()}?mode=ro", uri=True) as db:
        for record in screened:
            key = record["entry"]["id"]
            source = sources[key[:2]][record["entry"]["original_id"]]
            try:
                item, _, scoped = prepare_entry(record, source)
                if embedding(db, item["revision"]["text_sha256"]) is None:
                    raise ValueError("No matching frozen vector")
                facts.append(scoped)
            except ValueError as error:
                excluded[key] = str(error)
    write(FACTS, (encode(facts) + "\n").encode())
    write(EXCLUDED, (encode(excluded) + "\n").encode())
    print(f"Prepared {len(facts)} scoped translation inputs with reusable vectors.")


def create_derivatives(screened):
    raw = (PHOTOS / screened["local"]["file"]).read_bytes()
    if sha(raw) != screened["local"]["sha256"]:
        raise ValueError("Cached photograph no longer matches the screened file")
    with Image.open(io.BytesIO(raw)) as original:
        photo = ImageOps.exif_transpose(original)
        if photo.mode not in ("RGB", "RGBA"):
            photo = photo.convert("RGB")
        profile = photo.info.get("icc_profile")
        result = []
        for name, size, quality in (("large", 1200, 86), ("compact", 640, 82)):
            derivative = photo.copy()
            derivative.thumbnail((size, size), Image.Resampling.LANCZOS)
            buffer = io.BytesIO()
            derivative.save(buffer, "WEBP", quality=quality, icc_profile=profile)
            result.append((name, buffer.getvalue()))
    return result


def prepared_media(screen_row):
    entry = screen_row["entry"]
    museum = entry["id"][:2]
    institution = "deutsches-museum" if museum == "dm" else f"smithsonian:{entry['unit'].lower()}"
    record_id = f"{institution.split(':')[0]}:{entry['original_id']}"
    receipt = VARIANTS / f"{digest(encode(['webp-1200-v1', screen_row]))}.json"
    if receipt.exists():
        media = read(receipt)
        if all((PUBLIC / row["public_key"]).is_file() for row in media["variants"]):
            return media
    photo = screen_row["photo"]
    media = media_item(
        {"record": {"id": record_id, "institution_id": institution}},
        photo["id"], photo["url"], SNAPSHOTS[museum], photo["credit"], photo["license"],
        {**photo["evidence"], "value": photo["license"], "input_url": screen_row["local"]["url"],
         "input_sha256": screen_row["local"]["sha256"]}, 1, create_derivatives(screen_row), {},
        ["Uncropped museum size derivative", "Proportional resize", "WebP encoding"],
    )
    write(receipt, (encode(media) + "\n").encode())
    return media


def prepare_variants():
    screened = read(SCREENING)
    with ThreadPoolExecutor(max_workers=8) as pool:
        for index, _ in enumerate(pool.map(prepared_media, screened), 1):
            if index % 250 == 0 or index == len(screened):
                print(f"Prepared {index}/{len(screened)} local photograph pairs", flush=True)


def localized_date(value, locale):
    # These forms carry the original year or range and its qualifier without
    # asking the translator to infer a date or expand an abbreviated year.
    if value == "Date not established for the cataloged specimen":
        return {
            "en": value, "it": "Data dell’esemplare non accertata",
            "pt-br": "Data do exemplar não estabelecida",
        }[locale]
    date = value.removeprefix("Manufactured ")
    year = r"([12]\d{3})"
    match = re.fullmatch(rf"(?:(ca\.?|circa|c\.|um|about|around|vor|before|nach|after)\s+)?{year}",
                         date, re.I)
    if match:
        qualifier, number = match.groups()
        qualifier = (qualifier or "").lower()
        kind = ("before" if qualifier in ("before", "vor") else "after" if qualifier in ("after", "nach")
                else "approximate" if qualifier else "exact")
        prefixes = {
            "before": ("Manufactured before", "Produzione prima del", "Fabricação antes de"),
            "after": ("Manufactured after", "Produzione dopo il", "Fabricação depois de"),
            "approximate": ("Manufactured around", "Produzione intorno al", "Fabricação por volta de"),
            "exact": ("Manufactured in", "Produzione nel", "Fabricação em"),
        }
        return f"{prefixes[kind][LOCALES.index(locale)]} {number}"
    if early_decade := re.fullmatch(rf"Anfang {year}er Jahre", date):
        start = early_decade[1]
        return {
            "en": f"Manufactured in the early {start}s",
            "it": f"Produzione all’inizio del decennio {start}–{int(start) + 9}",
            "pt-br": f"Fabricação no início da década de {start}",
        }[locale]
    if decade := re.fullmatch(rf"{year}er Jahre", date):
        start = int(decade[1])
        return {
            "en": f"Manufactured in the {start}s",
            "it": f"Produzione tra il {start} e il {start + 9}",
            "pt-br": f"Fabricação entre {start} e {start + 9}",
        }[locale]
    if decades := re.fullmatch(rf"{year}s\s*[-–—]\s*{year}s", date):
        start, end = decades.groups()
        return {
            "en": f"Manufactured in the {start}s–{end}s",
            "it": f"Produzione tra il {start} e il {int(end) + 9}",
            "pt-br": f"Fabricação entre {start} e {int(end) + 9}",
        }[locale]
    if interval := re.fullmatch(rf"{year}\s*[-–—]\s*{year}", date):
        start, end = interval.groups()
        if start == end:
            return localized_date(f"Manufactured {start}", locale)
        return {
            "en": f"Manufactured between {start} and {end}",
            "it": f"Produzione tra il {start} e il {end}",
            "pt-br": f"Fabricação entre {start} e {end}",
        }[locale]
    return None


def display_fields(presentation, scoped, locale):
    fields = {field: value for field, value in presentation.items() if field != "evidence"}
    # Field references belong in provenance, even when the provider echoes
    # their keys at the end of otherwise usable localized prose.
    keys = "|".join(re.escape(key) for key in scoped["source"])
    fields["summary"] = re.sub(rf"\s*\[(?:{keys})(?:\s*[,;]\s*(?:{keys}))*\]", "",
                               fields["summary"]).strip()
    if date := localized_date(scoped["display_date"], locale):
        fields["date"] = date
    return fields


def apply_translation(item, selection, facts, translated, media, key_hash, amendment=None):
    amendment = amendment or {}
    corrected = amendment.get("presentations", {})
    presentations = {locale: display_fields(presentation, facts, locale)
                     for locale, presentation in translated.items()}
    for locale, fields in corrected.items():
        presentations[locale].update(fields)
    selection["presentations"] = presentations
    prepare_presentations(item, selection, item["revision"]["original_fields"]["projection"])
    for presentation in item["presentations"]:
        locale = presentation["locale"]
        presentation["translation_version"] = "luna-scoped-v3"
        presentation["field_provenance"].update(
            {"summary": translated[locale]["evidence"], "method": "luna-scoped-v3", "job_key": key_hash,
             "date": "cataloged specimen manufacture" if facts["date_role"] else "no scoped specimen date",
             "alt": "catalog title of photograph subject"}
        )
        for field in corrected.get(locale, {}):
            presentation["field_provenance"][field] = amendment["source"]
    record_id = item["record"]["id"]
    if media["link"]["record_id"] != record_id:
        raise ValueError(f"{record_id} has a photograph assigned to a different specimen")
    media["alts"] = [
        {"record_id": record_id, "asset_id": media["asset"]["id"],
         "locale": locale, "alt_text": presentation["alt"]}
        for locale, presentation in presentations.items()
    ]
    item["media"] = [media]


def build_release(cut):
    package = read(ACTIVE_SAMPLE)
    scoped = {facts["record_id"]: facts for facts in read(FACTS)}
    screened = read(SCREENING)
    sources = sources_for([row["entry"] for row in screened])
    excluded = read(EXCLUDED)
    ledger = Ledger(WORK / "preparation-ledger.sqlite")
    require_pilot_review(ledger, package, WORK / "pilot-review.json")
    prepared = []
    overrides = read(WORK.parent / "expansion-overrides.json")
    with sqlite3.connect(f"{(EVALUATION / '.cache/embeddings.sqlite').as_uri()}?mode=ro", uri=True) as db:
        for screen_row in screened:
            key = screen_row["entry"]["id"]
            if key in excluded or key in cut:
                continue
            museum = key[:2]
            row = sources[museum][screen_row["entry"]["original_id"]]
            item, selection, facts = prepare_entry(screen_row, row)
            submitted = scoped[item["record"]["id"]]
            if submitted != facts:
                raise ValueError(f"Translation inputs changed since preparation for {key}")
            # Use the saved submission order for the source-key enum. The
            # database payload hash includes that exact order.
            job = translation_job(submitted, item["record"]["id"])
            key_hash = job_key(job)
            state = ledger.db.execute("SELECT state FROM operations WHERE key=?", (key_hash,)).fetchone()
            if state is None or state["state"] == "pending":
                raise ValueError(f"{key} is missing a settled translation for its saved request")
            if state["state"] == "rejected":
                excluded[key] = "Provider response failed translation validation"
                continue
            translated = ledger.cached(key_hash, item["record"]["id"])["presentations"]
            apply_translation(item, selection, facts, translated, prepared_media(screen_row), key_hash,
                              overrides.get(item["record"]["id"]))
            vector = embedding(db, item["revision"]["text_sha256"])
            if vector is None:
                raise ValueError(f"Expected reusable vector unavailable for {key}")
            item["embedding_reused"] = True
            package["vectors"][item["revision"]["text_sha256"]] = vector
            prepared.append(item)
            if len(prepared) % 200 == 0:
                print(f"Prepared {len(prepared)} translated entries and image pairs", flush=True)
    package["records"].extend(prepared)
    package["exclusions"].update({**excluded, **cut})
    package["rules_version"] = "local-development-expanded-v1"
    package["projection_version"] = "museum-presentation-v3"
    payload = (encode(package) + "\n").encode()
    write(RELEASE, payload)
    counts = Counter(item["entry"]["role"] for item in package["records"])
    print(f"Prepared local-{sha(payload)[:16]} with {dict(counts)}.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("phase", choices=("screen", "facts", "media", "release"))
    parser.add_argument("--exclude", type=Path, help="Local JSON mapping of reviewed exclusions to reasons.")
    arguments = parser.parse_args()
    if arguments.phase == "screen":
        screen()
    elif arguments.phase == "facts":
        prepare_facts()
    elif arguments.phase == "media":
        prepare_variants()
    else:
        build_release(read(arguments.exclude) if arguments.exclude else {})


if __name__ == "__main__":
    main()
