"""List and cache the anonymous S3 metadata export, pinned by shard ETag."""
import hashlib
import json
import re
import shutil
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request, urlopen
from xml.etree import ElementTree

ROOT = Path(__file__).resolve().parent
CACHE = ROOT / ".cache"
BUCKET = "https://smithsonian-open-access.s3.us-west-2.amazonaws.com/"
UNITS = ("NMAH", "NASM")


def write_json(path, value):
    temp = path.with_suffix(".tmp")
    temp.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    temp.replace(path)


def list_shards(unit):
    prefix = f"metadata/edan/{unit.lower()}/"
    with urlopen(BUCKET + "?" + urlencode({"list-type": 2, "prefix": prefix}), timeout=30) as reply:
        root = ElementTree.fromstring(reply.read())
    if root.findtext("{*}IsTruncated") != "false":
        raise RuntimeError(f"Incomplete listing: {unit}")
    result = []
    for entry in root.findall("{*}Contents"):
        key = entry.findtext("{*}Key")
        if re.fullmatch(prefix + r"[0-9a-f]{2}\.txt", key):
            result.append(dict(unit=unit, key=key, bytes=int(entry.findtext("{*}Size")),
                               modified=entry.findtext("{*}LastModified"),
                               etag=entry.findtext("{*}ETag")))
    if len(result) != 256:
        raise RuntimeError(f"Expected 256 shards for {unit}, received {len(result)}")
    return result


def filename(entry):
    return CACHE / "raw" / entry["unit"] / (Path(entry["key"]).stem + "-" + entry["etag"].strip('"') + ".txt")


def download(entry):
    path = filename(entry)
    expected = entry["etag"].strip('"')
    if not re.fullmatch(r"[a-f0-9]{32}", expected):
        raise RuntimeError(f"Unexpected non-MD5 ETag: {entry}")
    if path.exists() and path.stat().st_size == entry["bytes"]:
        with path.open("rb") as source:
            if hashlib.file_digest(source, "md5").hexdigest() == expected:
                return
    temp = path.with_suffix(".part")
    for attempt in range(4):
        try:
            digest = hashlib.md5()
            request = Request(BUCKET + entry["key"], headers={"If-Match": entry["etag"]})
            with urlopen(request, timeout=45) as reply, temp.open("wb") as target:
                if reply.headers.get("ETag") != entry["etag"]:
                    raise ValueError(f"S3 ETag changed: {entry['key']}")
                while block := reply.read(256 * 1024):
                    target.write(block)
                    digest.update(block)
            if temp.stat().st_size != entry["bytes"] or digest.hexdigest() != expected:
                raise ValueError(f"Invalid size or checksum: {entry['key']}")
            temp.replace(path)
            return
        except (OSError, ValueError):
            if attempt == 3:
                raise
            time.sleep(2**attempt)


def main():
    CACHE.mkdir(exist_ok=True)
    manifest = CACHE / "snapshot.json"
    if manifest.exists():
        entries = json.loads(manifest.read_text())
    else:
        entries = [entry for unit in UNITS for entry in list_shards(unit)]
        write_json(manifest, entries)
    deficit = sum(entry["bytes"] for entry in entries if not filename(entry).exists())
    print(f"{len(entries)} shards, {sum(entry['bytes'] for entry in entries):,} bytes; up to {deficit:,} missing", flush=True)
    if shutil.disk_usage(CACHE).free < deficit + 1_000_000_000:
        raise RuntimeError("Insufficient disk space for data and analysis")
    for unit in UNITS:
        (CACHE / "raw" / unit).mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(max_workers=10) as pool:
        for index, _ in enumerate(pool.map(download, entries), 1):
            if index % 32 == 0:
                print(f"{index}/{len(entries)} verified", flush=True)


if __name__ == "__main__":
    main()
