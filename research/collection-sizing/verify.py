"""Small checks against the public Smithsonian API and sampled URLs."""
import argparse
import io
import json
import os
import sqlite3
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import quote, urlencode
from urllib.request import Request, urlopen

from analyze import BITS, CACHE, media, structured, write_json

API = "https://api.si.edu/openaccess/api/v1.0/"
QUERIES = {f"{unit}-{kind}": (f"unit_code:{unit}{criteria}", 1)
           for unit in ("NMAH", "NASM") for kind, criteria in (
               ("total", ""), ("cc0", " AND media_usage:CC0"),
               ("cc0-images", " AND media_usage:CC0 AND online_media_type:Images"),
           )}
QUERIES.update({
    "NMAH-tech": ("unit_code:NMAH AND media_usage:CC0 AND (telegraph OR microscope OR calculator)",12),
    "NASM-tech": ("unit_code:NASM AND media_usage:CC0 AND (satellite OR aircraft OR telescope)",12),
})


EXTRA_QUERIES = {
    "NPM-automation": ("unit_code:NPM AND media_usage:CC0 AND (sorting machine OR optical character recognition)", 4),
    "SIL-science": ("unit_code:SIL AND media_usage:CC0 AND (astronomy OR microscope OR sundial)", 4),
    "NMNHMINSCI-meteorites": ("unit_code:NMNHMINSCI AND media_usage:CC0 AND meteorite", 4),
}


def fetch(url, limit, headers=None):
    request = Request(url, headers={"User-Agent": "MuseumLensResearch/1.0", **(headers or {})})
    try:
        with urlopen(request, timeout=18) as response:
            data = response.read(limit + 1)
            return {"status": response.status, "final_url": response.url, "content_type": response.headers.get("Content-Type"),
                    "bytes_read": min(len(data), limit), "truncated": len(data) > limit}, data[:limit]
    except HTTPError as error:
        return {"status": error.code, "content_type": error.headers.get("Content-Type")}, b""
    except (OSError, URLError) as error:
        return {"status": None, "error": str(error.reason if isinstance(error, URLError) else error)}, b""


def api_query(item):
    key, (query, rows) = item
    params = {"api_key": os.getenv("SMITHSONIAN_API_KEY", "DEMO_KEY"), "q": query, "rows": rows}
    response, data = fetch(API+"search?"+urlencode(params), 5_000_000)
    if response["status"] == 200 and not response["truncated"]:
        document = json.loads(data)
        write_json(CACHE/"api"/f"{key}.json", document)
    return key, response["status"]


def comparison(db, key, query):
    file = CACHE/"api"/f"{key}.json"
    summary = {"query": query, "rows": [], "row_count_api": None}
    if not file.exists():
        return summary
    result = json.loads(file.read_text())["response"]
    summary["row_count_api"] = result["rowCount"]
    for row in result["rows"]:
        _, _, descriptive, *_ = structured(row)
        native = descriptive.get("record_ID", row["url"].split(":")[-1])
        assets, models, *_ = media(descriptive)
        s3 = db.execute("SELECT bits FROM records WHERE unit=? AND key=?", (row["unitCode"],native.casefold())).fetchone()
        summary["rows"].append({"id": native, "title": row["title"], "photo_heuristic_api": len(assets),
                                "package_3d_cc0_api": len(models), "present_in_s3": bool(s3) if row["unitCode"] in ("NMAH", "NASM") else None,
                                "photo_heuristic_s3": bool(s3[0] & BITS["image_cc0"]) if s3 else None,
                                "package_3d_cc0_s3": bool(s3[0] & BITS["model_3d_cc0"]) if s3 else None})
    return summary


def api_content(record_id):
    path = "content/" + quote("edanmdm:"+record_id, safe=":")
    params = {"api_key": os.getenv("SMITHSONIAN_API_KEY", "DEMO_KEY")}
    result, body = fetch(API+path+"?"+urlencode(params), 5_000_000)
    # Avoid recording API credentials in output URLs.
    summary = {"id":record_id, "status":result["status"]}
    if result["status"] == 200 and not result["truncated"]:
        document = json.loads(body)["response"]
        row = document.get("content", document)
        if "descriptiveNonRepeating" not in row:
            row = row.get("content", {})
        descriptive = row.get("descriptiveNonRepeating", {})
        photos, models, rights, *_ = media(descriptive)
        summary.update({"photo_ids_cc0": [item["key"] for item in photos],
                        "model_ids_cc0": [item["key"] for item in models],
                        "rights": dict(rights), "record_id_api": descriptive.get("record_ID")})
    return summary


def check_link(job):
    from PIL import Image
    record_id, purpose, url = job
    response, data = fetch(url, 2_500_000 if purpose.startswith("image") else 160_000)
    result = {"id": record_id, "purpose": purpose, "url": url, **response}
    if purpose.startswith("image") and result["status"] == 200:
        try:
            with Image.open(io.BytesIO(data)) as img:
                img.load()
                result["width"], result["height"] = img.size
                tile = img.copy()
                tile.thumbnail((330, 260))
                tile.convert("RGB").save(CACHE/"verification"/f"{record_id}-{purpose}.jpg")
        except OSError as error:
            result["decoded"] = False
            result["image_error"] = str(error)
        else:
            result["decoded"] = True
    elif result["status"] == 200:
        content = data.lower()
        result["contains_record_id"] = record_id.lower().encode() in content
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--api", action="store_true", help="Refresh eight public API searches")
    parser.add_argument("--extra", action="store_true", help="Run three scoped probes of other Smithsonian units")
    parser.add_argument("--checks", help="Optional JSON array with IDs, photo and source URLs for direct inspection")
    parser.add_argument("--content", nargs="*", default=[])
    args = parser.parse_args()
    (CACHE/"api").mkdir(exist_ok=True)
    (CACHE/"verification").mkdir(exist_ok=True)
    with ThreadPoolExecutor(5) as executor:
        if args.api:
            print(dict(executor.map(api_query, QUERIES.items())))
        if args.extra:
            print(dict(executor.map(api_query, EXTRA_QUERIES.items())))
        with sqlite3.connect(f"file:{CACHE/'analysis.sqlite'}?mode=ro", uri=True) as db:
            summaries = {key: comparison(db, key, query) for key,(query,_) in (QUERIES | EXTRA_QUERIES).items()}
        result = {"search": summaries}
        if args.content:
            result["content"] = list(executor.map(api_content, args.content))
        if args.checks:
            result["direct_urls"] = list(executor.map(check_link, json.loads(Path(args.checks).read_text())))
        write_json(CACHE/"verification"/"checks.json", result)


if __name__ == "__main__":
    main()
