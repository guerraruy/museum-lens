"""Small pinned Zenodo archive and scoped Smithsonian observations."""
import argparse
import hashlib
import json
import re
import shutil
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen
from xml.etree import ElementTree as ET

ROOT = Path(__file__).resolve().parent
CACHE = ROOT / ".cache"
ZENODO = "https://zenodo.org/api/records/23390321"
S3 = "https://smithsonian-open-access.s3.us-west-2.amazonaws.com/"
API = "https://api.si.edu/openaccess/api/v1.0/search"
UNITS = ("nmnhminsci", "nmnhpaleo", "npm", "sil")
PREFIXES = ("17", "49", "83", "b6", "e5")
PROBES = {
    "npm-processing": ("NPM", '("sorting machine" OR "letter sorter" OR Transorma OR "optical character recognition" OR "mail processing")'),
    "npm-transport": ("NPM", '("mail wagon" OR "railway post office" OR "mail truck")'),
    "nmnhminsci-meteorite": ("NMNHMINSCI", '(Orgueil OR Allende OR "ALH 84001" OR "Hoba" OR "Ahnighito")'),
    "nmnhminsci-mineral": ("NMNHMINSCI", '("Acasta Gneiss" OR Smithsonite OR "type specimen" OR "Uvalde core")'),
    "nmnhpaleo-types": ("NMNHPALEO", '("Burgess Shale" OR "Tiktaalik" OR "Stegosaurus" OR "holotype")'),
    "sil-history": ("SIL", '(Hooke OR Galilei OR Vesalius OR Huygens OR "Heralds of Science" OR "scientific instruments")'),
}


def write_json(path, value):
    temp = path.with_suffix(".tmp")
    temp.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    temp.replace(path)


def request(url, timeout=30):
    return urlopen(Request(url, headers={"User-Agent": "MuseumLensResearch/1.0"}), timeout=timeout)


def get_json(url):
    with request(url) as response:
        return json.load(response)


def cached_download(url, path, size, md5):
    if path.exists() and path.stat().st_size == size:
        with path.open("rb") as f:
            if hashlib.file_digest(f, "md5").hexdigest() == md5:
                return
    temp = path.with_suffix(".download")
    with request(url) as source, temp.open("wb") as target:
        shutil.copyfileobj(source, target, 128 * 1024)
    with temp.open("rb") as f:
        if temp.stat().st_size != size or hashlib.file_digest(f, "md5").hexdigest() != md5:
            raise ValueError(f"Data integrity mismatch: {url}")
    temp.replace(path)


def zenodo(refresh=False):
    for name, endpoint in (("zenodo", ZENODO), ("latest", ZENODO + "/versions/latest")):
        path = CACHE / f"{name}.json"
        if refresh or not path.exists():
            write_json(path, get_json(endpoint))
    release = json.loads((CACHE/"zenodo.json").read_text())
    for item in release["files"]:
        path = CACHE / ("dm.tar.gz" if item["key"].endswith(".tar.gz") else "datasheet.pdf")
        cached_download(item["links"]["self"], path, item["size"], item["checksum"].split(":")[-1])


def list_si_unit(unit):
    prefix = f"metadata/edan/{unit}/"
    with request(S3 + "?" + urlencode({"list-type": 2, "prefix": prefix})) as body:
        root = ET.parse(body).getroot()
    if root.findtext("{*}IsTruncated") != "false":
        raise RuntimeError(f"S3 list truncated: {unit}")
    result = []
    for element in root.findall("{*}Contents"):
        key = element.findtext("{*}Key")
        if re.fullmatch(prefix + r"[0-9a-f]{2}\.txt", key):
            result.append({"key": key, "bytes": int(element.findtext("{*}Size")),
                           "etag": element.findtext("{*}ETag").strip('"'),
                           "modified": element.findtext("{*}LastModified")})
    return result


def si_shards():
    base = CACHE / "si"
    base.mkdir(exist_ok=True)
    for unit in UNITS:
        path = base / f"{unit}-listing.json"
        if not path.exists():
            write_json(path, list_si_unit(unit))
    jobs = []
    for unit in UNITS:
        entries = json.loads((base / f"{unit}-listing.json").read_text())
        for entry in entries:
            stem = Path(entry["key"]).stem
            if stem in PREFIXES:
                jobs.append((S3+entry["key"], base/f"{unit}-{stem}.jsonl", entry["bytes"], entry["etag"]))
    with ThreadPoolExecutor(max_workers=4) as executor:
        list(executor.map(lambda job: cached_download(*job), jobs))


def si_api():
    base = CACHE / "si"
    base.mkdir(exist_ok=True)
    runs = {unit+"-total": f"unit_code:{unit.upper()}" for unit in UNITS}
    runs.update({key: f"unit_code:{unit} AND media_usage:CC0 AND {terms}" for key,(unit,terms) in PROBES.items()})
    for key, query in runs.items():
        path = base/f"api-{key}.json"
        if path.exists():
            if json.loads(path.read_text()).get("http")==429:
                print("Cached Smithsonian 429; using S3 and prior observations.", flush=True)
                break
            continue
        try:
            result = get_json(API + "?" + urlencode({"q":query, "rows":0 if key.endswith("-total") else 20,
                                                    "api_key":"DEMO_KEY"}))
        except HTTPError as error:
            write_json(path, {"query":query,"http":error.code})
            if error.code == 429:
                print("Smithsonian quota response 429; stopping public API probes.", flush=True)
                break
        except (URLError, OSError) as error:
            write_json(path, {"query":query,"error":str(error)})
        else:
            write_json(path, {"query":query,"http":200,"response":result.get("response")})


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", choices=("dm","si","si-api","all"))
    parser.add_argument("--refresh-zenodo", action="store_true")
    args = parser.parse_args()
    CACHE.mkdir(exist_ok=True)
    if args.source in ("dm","all"):
        zenodo(args.refresh_zenodo)
    if args.source in ("si","all"):
        si_shards()
    if args.source in ("si-api","all"):
        si_api()


if __name__ == "__main__":
    main()
