"""Aggregate completed census and model collection sizes without embedding calls."""
import argparse
import hashlib
import os
import json
import re
import sqlite3
from collections import Counter, defaultdict, deque
from pathlib import Path

from analyze import BITS, CACHE, DIRECTORY, RULES, SUBTHEME_THEME, loads, write_json

SIZES = (5000, 10000, 25000, 50000, 100000)
DIMS = (256, 512, 768, 1024, 1536)
PRICES = {"text-embedding-3-small": 0.02, "text-embedding-3-large": 0.13}
SERIES = {
    "apothecary": r"albarello|apothecar|pharmaceutical container|drug jar|syrup jar",
    "patent_printing": r"printing|lithograph|typesetting|platen press|letterpress|copying press",
    "patent_mining_lamp": r"min(?:er|ing)|safety lamp",
    "patent_sewing": r"sewing machine|stitch machine",
    "patent_steam": r"steam|boiler",
    "mathematical_models": r"geometric model|polyhedr(?:a|on)|mathematical model|descriptive geometry|wheeler,|martin berman",
    "aircraft_indicators": r"^indicator,|^gauge,|\bairspeed indicator\b|\bflight instrument\b",
}
SERIES = {k: re.compile(v, re.I) for k, v in SERIES.items()}
THEME_ORDER = tuple(RULES["themes"])
DIAGNOSTIC_SUBTHEMES = {
    "eletricidade_magnetismo": re.compile(r"\b(?:magnet(?:ism|ometer|ic induction)|galvanometer|electrostatic|electromagnet|voltmeter|ammeter|electrometer|induction coil|dynamo|electric generator)s?\b", re.I),
    "automacao_industrial": re.compile(r"\b(?:industrial automat\w*|industrial robot|numerical control|assembly line|jacquard loom|power loom|optical character recognition)s?\b", re.I),
    "medicao_civil_tempo": re.compile(r"\b(?:chronometer|sundial|pocket watch|wristwatch|clock|timepiece|watch movement|horology)s?\b", re.I),
    "computacao_digital": re.compile(r"\b(?:digital computer|microcomputer|mainframe|microprocessor|personal computer|computer memory|magnetic core memory|magnetic drum|minicomputer)s?\b", re.I),
}


QUALITY_GROUPS = ("A", "B", "B_with_photo", "B_without_photo", "C")
REVIEWED_COLLECTIONS = {
    "historia_computacao": "Computers & Business Machines",
    "navegacao_cartografia": "Measuring & Mapping",
    "fabricacao_automacao": "Work and Industry: Mechanisms",
}
DOCUMENT_COMPONENTS = {"poster", "pamphlet", "chromolithograph", "sketch", "brochure", "prescription label",
                       "embroidery", "campaign button", "commemorative button"}
GENERALIST_TITLES = re.compile(r"^(?:human skull|sailor.s embroidery|button,.*(?:AIDS|SIDA))\b", re.I)


def review_lexical_hits(record):
    """Narrow known broad labels without a second pass over S3."""
    evidence = record["evidence"]
    removals = []
    for subtheme, collection in REVIEWED_COLLECTIONS.items():
        hit = evidence.get(subtheme, {})
        if hit.get("exact_collection") == collection and not ({"title", "type", "narrative"} & hit.keys()):
            del evidence[subtheme]
            removals.append(subtheme)
    submarine = evidence.get("transportes_terrestres_aquaticos", {})
    submarine_terms = {value[1] for value in submarine.values() if isinstance(value, list)}
    title = record["title"].casefold()
    if "cable" in title and submarine_terms == {"submarine"}:
        del evidence["transportes_terrestres_aquaticos"]
        removals.append("transportes_terrestres_aquaticos")
    if GENERALIST_TITLES.search(record["title"]) or any(
            value.casefold().split(";")[0].strip() in DOCUMENT_COMPONENTS for value in record["types"]):
        removals.extend(evidence)
        evidence.clear()
    record["themes"] = sorted({SUBTHEME_THEME[sub] for sub in evidence})
    if not evidence:
        record["flags"] = [flag for flag in record["flags"] if flag not in QUALITY_GROUPS]
        record["exclusion"] = "post_pilot_generalist_mismatch"
    return removals


def series(record):
    words = " | ".join([record["title"], *record["types"]])
    for key, pattern in SERIES.items():
        if key.startswith("patent_") and "patent_model" not in record["nature"]:
            continue
        if key == "aircraft_indicators" and record["unit"] != "NASM":
            continue
        if pattern.search(words):
            return key
    return None


def top(counts, n=12, only_repeated=False):
    return [{"value": key, "records": count} for key, count in sorted(counts.items(), key=lambda row: (-row[1], row[0]))
            if not only_repeated or count > 1][:n]


def repetition(counts):
    return {"groups": sum(count > 1 for count in counts.values()),
            "records_in_groups": sum(count for count in counts.values() if count > 1),
            "excess_over_one_per_group": sum(count-1 for count in counts.values() if count > 1),
            "largest": top(counts, only_repeated=True)}


def flags_counter():
    return Counter(dict.fromkeys(("records", *BITS), 0))


def accumulate(counts, bits, n=1):
    counts["records"] += n
    for name, flag in BITS.items():
        if bits & flag:
            counts[name] += n


def distribution(numbers):
    numbers = sorted(numbers)
    if not numbers:
        return None
    return {"total": sum(numbers), "mean": round(sum(numbers)/len(numbers), 2),
            "median": numbers[(len(numbers) - 1)//2], "p90": numbers[(len(numbers)-1)*9//10],
            "p99": numbers[(len(numbers)-1)*99//100], "max": numbers[-1]}


def pack(record):
    core = {key: record[key] for key in ("id", "edan_id", "title", "source", "ark",
            "types", "topics", "places", "dates", "names", "physical", "notes", "themes",
            "nature", "unit", "metadata_access", "flags")}
    core["media"] = record["photos"][:3] + record["models"][:1]
    return core


def representation(record, encoder):
    lines = []
    for label, values in (
        ("Title", [record["title"]]), ("Object type", record["types"]), ("Date", [" ".join(x) for x in record["dates"]]),
        ("People / organizations", [f"{role}: {name}" for role, name in record["names"]]),
        ("Place", record["places"]), ("Topics", record["topics"]), ("Physical description", record["physical"]),
    ):
        if values:
            lines.append(f"{label}: " + " | ".join(dict.fromkeys(values)))
    header = "\n".join(lines)
    narrative = "\n".join(value for _, value in record["notes"])
    # The payload is a UTF-8 compact JSON record with up to three photographs.
    normalized_bytes = len(json.dumps(pack(record), ensure_ascii=False, separators=(",", ":")).encode())
    complete = header + ("\nDescription: " + narrative if narrative else "")
    full = encoder.encode_ordinary(complete)
    discovery = encoder.encode_ordinary(header)
    # One combined vector, capped at 8191 tokens. No candidate is assumed to fit without measuring.
    merged_tokens = min(8191, len(full))
    # Hybrid: short records stay whole. Long records use narrative windows plus a repeated title header.
    prefix = encoder.encode_ordinary(f"Title: {record['title']}\nDescription: ")
    body = encoder.encode_ordinary(narrative)
    chunks = [body[left:left+448] for left in range(0, len(body), 384) if left == 0 or left+64 < len(body)]
    evidence_tokens = sum(len(prefix)+len(chunk) for chunk in chunks)
    if len(full) <= 512 or len(chunks) < 2:
        hybrid = (1, merged_tokens, len(encoder.decode(full[:8191]).encode()))
    else:
        hybrid = (len(chunks), evidence_tokens, sum(len(encoder.decode(prefix + chunk).encode()) for chunk in chunks))
    if "B" in record["flags"]:
        separate = (1 + len(chunks), min(256, len(discovery)) + evidence_tokens,
                    len(encoder.decode(discovery[:256]).encode())
                    + sum(len(encoder.decode(prefix + chunk).encode()) for chunk in chunks))
    else:
        separate = (1, min(256, len(discovery)), len(encoder.decode(discovery[:256]).encode()))
    return {"metadata_bytes": normalized_bytes, "text_bytes_unified": len(complete.encode()),
            "tokens_unified_uncapped": len(full),
            "one_per_object": (1, merged_tokens, len(encoder.decode(full[:8191]).encode())),
            "hybrid": hybrid, "discovery_plus_evidence": separate}


def fair_order(records, memberships):
    """Rank within each primary theme and round-robin the queues."""
    queues = defaultdict(list)
    for record in records:
        if not record["themes"]:
            continue
        primary = min(record["themes"], key=lambda theme: (memberships[theme], THEME_ORDER.index(theme)))
        record["primary"] = primary
        queues[primary].append(record)
    for name, rows in queues.items():
        rows.sort(key=lambda r: (
            "C" not in r["flags"], "B" not in r["flags"], "component_without_context" in r["flags"],
            "full_image" not in r["flags"], "date_useful" not in r["flags"],
            -min(r["words"], 300), hashlib.blake2s(r["id"].encode(), digest_size=4).digest(),
        ))
        queues[name] = deque(rows)
    while queues:
        for name in THEME_ORDER:
            queue = queues.get(name)
            if queue:
                yield queue.popleft()
                if not queue:
                    del queues[name]


def scenario(records, encoder, measurements):
    flags = Counter()
    groups = Counter()
    families = Counter()
    primary = Counter()
    themes = Counter()
    titles = Counter()
    subthemes = Counter()
    text = defaultdict(list)
    for record in records:
        flags.update(record["flags"])
        primary[record["primary"]] += 1
        themes.update(record["themes"])
        subthemes.update(record["evidence"].keys())
        groups[record["unit"]] += 1
        titles[record["title_key"]] += 1
        if record["series"]:
            families[record["series"]] += 1
        if record["id"] not in measurements:
            measurements[record["id"]] = representation(record, encoder)
        for key, value in measurements[record["id"]].items():
            text[key].append(value)
    metrics = {}
    for method in ("one_per_object", "hybrid", "discovery_plus_evidence"):
        vectors, tokens, text_bytes = (sum(values) for values in zip(*text[method]))
        metrics[method] = {"vectors": vectors, "tokens": tokens, "input_utf8_bytes": text_bytes,
                           "usd_initial": {name: round(tokens/1_000_000*price, 6) for name, price in PRICES.items()},
                           "raw_vector_bytes": {dtype: {str(dim): vectors*dim*width for dim in DIMS}
                                                for dtype, width in (("float32",4),("float16",2),("int8",1))}}
    return {"objects": len(records), "museums": dict(groups), "primary_themes": dict(primary),
            "themes_multilabel": dict(themes), "subthemes_multilabel": dict(subthemes),
            "quality": {name: flags[name] for name in BITS},
            "image_coverage": round(flags["image_cc0"] / len(records), 5),
            "distinct_normalized_titles": len(titles), "repeated_titles": repetition(titles),
            "series_flags": dict(families), "normalized_jsonl_bytes": sum(text["metadata_bytes"]) + len(records),
            "unified_document_tokens": distribution(text["tokens_unified_uncapped"]),
            "unified_text_utf8_bytes": sum(text["text_bytes_unified"]), "strategies": metrics}


def summarize(db, source_manifest):
    expected = {entry["key"]: (entry["bytes"], entry["etag"]) for entry in source_manifest}
    shards = list(db.execute("SELECT key,bytes,lines,blanks,rights,duplicate_rows,identical_hash_rows,etag FROM shards ORDER BY key"))
    assert {row[0]: (row[1],row[-1]) for row in shards} == expected, "Snapshot not fully processed"
    result = {"snapshot": {"source": "https://registry.opendata.aws/smithsonian-open-access/",
                           "manifest_sha256": hashlib.sha256((CACHE/"snapshot.json").read_bytes()).hexdigest(),
                           "shards": [{"key": key, "bytes": size, "lines": count, "etag": etag}
                                      for key, size, count, _, _, _, _, etag in shards]},
              "analysis": {}, "totals": {}, "museums": {}, "themes": {}, "subthemes": {}, "diagnostic_subthemes": {}}
    units = sorted({entry["unit"] for entry in source_manifest})
    snapshots = {}
    rights_all = Counter()
    for unit in units:
        unit_shards = [row for row in shards if f"/{unit.lower()}/" in row[0]]
        rights = Counter()
        for row in unit_shards:
            rights.update(loads(row[4]))
        rights_all.update(rights)
        snapshots[unit] = {"shards": len(unit_shards), "empty_shards": sum(row[1] == 0 for row in unit_shards),
                           "bytes": sum(row[1] for row in unit_shards),
                           "raw_jsonl_records": sum(row[2] for row in unit_shards), "blank_lines": sum(row[3] for row in unit_shards),
                           "duplicate_id_rows": sum(row[5] for row in unit_shards),
                           "duplicate_id_and_upstream_hash_rows": sum(row[6] for row in unit_shards),
                           "asset_rights_raw_rows": dict(rights),
                           "first_modified": min(e["modified"] for e in source_manifest if e["unit"] == unit),
                           "last_modified": max(e["modified"] for e in source_manifest if e["unit"] == unit)}
    result["snapshot"]["museums"] = snapshots
    raw_counts = {unit: flags_counter() for unit in units}
    relevant = {unit: flags_counter() for unit in units}
    for unit, bits, rel, n in db.execute("SELECT unit,bits,relevant,count(*) FROM records GROUP BY unit,bits,relevant"):
        accumulate(raw_counts[unit], bits, n)
        if rel:
            accumulate(relevant[unit], bits, n)
    by_theme = {t: {unit: flags_counter() for unit in units} for t in THEME_ORDER}
    by_sub = {s: {unit: flags_counter() for unit in units} for s in SUBTHEME_THEME}
    diagnostic = {name: {unit: flags_counter() for unit in units} for name in DIAGNOSTIC_SUBTHEMES}
    theme_memberships_per_object = Counter()
    exclusion_counts = {unit: Counter() for unit in units}
    for unit, exclusion, count in db.execute("SELECT unit,exclusion,count(*) FROM records WHERE NOT relevant GROUP BY unit,exclusion"):
        exclusion_counts[unit][exclusion or "no_thematic_signal"] = count
    title_groups = {key: Counter() for key in ("relevant", "A", "B", "C")}
    description_pairs = {key: Counter() for key in ("relevant", "A")}
    description_groups = Counter()
    photos = {key: Counter() for key in ("relevant", "A")}
    series_groups = {key: Counter() for key in ("relevant", "A", "B", "C")}
    collection_groups = {key: Counter() for key in ("relevant", "A")}
    nature_groups = {key: Counter() for key in ("relevant", "A", "B", "C")}
    series_eligible = []
    review_removals = Counter()
    candidate_path = CACHE / "candidates.jsonl"
    with candidate_path.with_suffix(".tmp").open("w", encoding="utf-8") as manifest:
        for bits, payload in db.execute("SELECT bits,payload FROM records WHERE relevant"):
            record = loads(payload)
            unit = record["unit"]
            review_removals.update(review_lexical_hits(record))
            if not record["evidence"]:
                exclusion_counts[unit]["post_pilot_generalist_mismatch"] += 1
                relevant[unit]["records"] -= 1
                for name, flag in BITS.items():
                    if bits & flag:
                        relevant[unit][name] -= 1
                        if name in QUALITY_GROUPS:
                            raw_counts[unit][name] -= 1
                continue
            manifest.write(json.dumps(record, ensure_ascii=False, separators=(",", ":")) + "\n")
            theme_memberships_per_object[len(record["themes"])] += 1
            for theme in record["themes"]:
                accumulate(by_theme[theme][unit], bits)
            for sub in record["evidence"]:
                accumulate(by_sub[sub][unit], bits)
            title_type = " | ".join([record["title"], *record["types"]])
            for name, pattern in DIAGNOSTIC_SUBTHEMES.items():
                if pattern.search(title_type):
                    accumulate(diagnostic[name][unit], bits)
            key = record["title_key"]
            series_key = series(record)
            record["series"] = series_key
            for group in ("relevant", "A", "B", "C"):
                if group == "relevant" or group in record["flags"]:
                    title_groups[group][key] += 1
                    nature_groups[group].update(record["nature"] or ["no_explicit_marker"])
                    if series_key:
                        series_groups[group][series_key] += 1
            for group in ("relevant", "A"):
                if group == "A" and "A" not in record["flags"]:
                    continue
                if record["notes"]:
                    narrative = " ".join(re.sub(r"\W+", " ", note.casefold()).strip() for _, note in record["notes"])
                    fingerprint = hashlib.blake2s(narrative.encode(), digest_size=8).hexdigest()
                    description_pairs[group][key+"|"+fingerprint] += 1
                    if group == "relevant":
                        description_groups[fingerprint] += 1
                photos[group].update({item["key"] for item in record["photos"]})
                collection_groups[group].update(record["sets"])
            if bits & (BITS["A"] | BITS["B"]):
                series_eligible.append(record)
    candidate_path.with_suffix(".tmp").replace(candidate_path)
    sum_counts = lambda counter_list: {key: sum(counter[key] for counter in counter_list) for key in ("records",*BITS)}
    result["totals"] = {"raw_unique": sum_counts(list(raw_counts.values())),
                        "potentially_relevant_unique": sum_counts(list(relevant.values())),
                        "thematic_memberships": sum(k*v for k,v in theme_memberships_per_object.items()),
                        "theme_count_per_relevant_record": dict(sorted(theme_memberships_per_object.items())),
                        "media_rights_raw_assets": dict(rights_all)}
    for unit in units:
        sample = raw_counts[unit]
        assert sample["records"] + snapshots[unit]["duplicate_id_rows"] == snapshots[unit]["raw_jsonl_records"]
        assert relevant[unit]["records"] + sum(exclusion_counts[unit].values()) == sample["records"]
        result["museums"][unit] = {"raw_unique": dict(sample), "potentially_relevant_unique": dict(relevant[unit]),
                                    "exclusions": dict(exclusion_counts[unit])}
    for block, aggregations in (("themes", by_theme), ("subthemes", by_sub), ("diagnostic_subthemes", diagnostic)):
        for name, counts in aggregations.items():
            result[block][name] = {"total": sum_counts(list(counts.values())), "by_museum": counts}
    for row in [*raw_counts.values(), *relevant.values(), *(v["total"] for v in result["themes"].values())]:
        assert sum(row[key] for key in ("words_0","words_1_39","words_40_119","words_120_299","words_300_plus")) == row["records"]
        assert row["records"] - row["words_0"] == row["narrative"]
        assert row["C"] <= min(row["A"], row["B_with_photo"], row["ready_photo_narrative_120"])
        assert row["B"] == row["B_with_photo"] + row["B_without_photo"]
        assert row["A"] <= min(row["identity_and_metadata_cc0"], row["image_cc0"])
        assert row["image_cc0"] >= row["multiple_images_cc0"]
        assert row["photo_narrative"] >= row["photo_narrative_40"] >= row["photo_narrative_120"]
    assert sum(v["total"]["records"] for v in result["themes"].values()) == result["totals"]["thematic_memberships"]
    duplicate_arks = db.execute("""SELECT count(*),coalesce(sum(n),0) FROM
        (SELECT count(*) n FROM records WHERE ark IS NOT NULL GROUP BY replace(ark,'http://','https://') HAVING n>1)""").fetchone()
    result["diversity"] = {"shared_ark": {"groups": duplicate_arks[0], "records": duplicate_arks[1]},
                           "normalized_titles": {k: repetition(v) for k,v in title_groups.items()},
                           "same_title_and_narrative": {k: repetition(v) for k,v in description_pairs.items()},
                           "same_narrative_any_title": repetition(description_groups),
                           "shared_photo_ids": {k: repetition(v) for k,v in photos.items()},
                           "series_indicators": {k: dict(v) for k,v in series_groups.items()},
                           "nature_indicators": {k: dict(v) for k,v in nature_groups.items()},
                           "largest_collections": {k: top(v) for k,v in collection_groups.items()}}
    result["analysis"].update(zip(("rules_sha256", "analysis_code_sha256"), db.execute("SELECT * FROM provenance").fetchone()))
    result["analysis"]["summary_code_sha256"] = hashlib.sha256(Path(__file__).read_bytes()).hexdigest()
    result["analysis"]["post_pilot_removed_subtheme_memberships"] = dict(review_removals)
    result["analysis"]["validation"] = {"snapshot_complete": True, "shard_md5_and_bytes": True, "jsonl_parsed": True,
                                           "identities_and_intersections_reconciled": True}
    return result, series_eligible


def plan_scenarios(result, eligible):
    from tiktoken import get_encoding
    os.environ.setdefault("TIKTOKEN_CACHE_DIR", str(CACHE / "tokenizer"))
    encoder = get_encoding("cl100k_base")
    counts_a = {theme: row["total"]["A"] for theme,row in result["themes"].items()}
    public = list(fair_order([r for r in eligible if "A" in r["flags"]], counts_a))
    evidence_only = list(fair_order([r for r in eligible if "B_without_photo" in r["flags"]],
                                    {t: row["total"]["B_without_photo"] for t,row in result["themes"].items()}))
    # B with a photo but failing A remains outside the public pool by design.
    ready = public + evidence_only
    measurements = {}
    models = {}
    for requested in SIZES:
        if requested > len(ready):
            models[str(requested)] = {"status": "unsupported",
                                      "shortfall_A_or_B_without_photo": requested-len(ready),
                                      "shortfall_public": requested-len(public)}
        else:
            models[str(requested)] = {"status": "public" if requested <= len(public) else "mixed_only",
                                       **scenario(ready[:requested], encoder, measurements)}
    title_cap, series_cap = 5, 80
    title_count, series_count, picked = Counter(), Counter(), []
    for r in public:
        if title_count[r["title_key"]] >= title_cap or (r["series"] and series_count[r["series"]] >= series_cap):
            continue
        title_count[r["title_key"]] += 1
        if r["series"]:
            series_count[r["series"]] += 1
        picked.append(r)
    editorial_target = 2000 if len(picked) >= 2000 else min(1000, len(picked))
    return {"pool_public": len(public), "pool_B_without_photo": len(evidence_only), "pool_public_plus_evidence": len(ready),
            "simulation_selection": {"primary_theme": "Rarest aligned theme in the candidate pool, with fixed order for ties.",
                                     "ordering": "A first; B without photo follows. Each pool uses theme round-robin and ranks C, B, contextual components, full-size media, useful date and text. B with photo that fails A is outside.",
                                     "editorial_title_cap": title_cap, "editorial_series_cap": series_cap,
                                     "public_after_editorial_caps": len(picked)},
            "encoder": "cl100k_base", "usd_per_million_input_tokens": PRICES, "requested": models,
            "editorial_visual_scenario": scenario(picked[:editorial_target], encoder, measurements) if picked else None}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--counts-only", action="store_true")
    args = parser.parse_args()
    with sqlite3.connect(f"file:{CACHE/'analysis.sqlite'}?mode=ro", uri=True) as db:
        result, eligible = summarize(db, loads((CACHE/"snapshot.json").read_bytes()))
    if not args.counts_only:
        result["scenarios"] = plan_scenarios(result, eligible)
    write_json(CACHE / "census.json", result)
    if not args.counts_only:
        check_file = CACHE / "verification" / "checks.json"
        if check_file.exists():
            result["smithsonian_api_and_direct_checks"] = loads(check_file.read_bytes())
        write_json(DIRECTORY / "statistics.json", result)
    totals = result["totals"]
    print({k: totals["potentially_relevant_unique"][k] for k in ("records","image_cc0","A","B","B_without_photo","C")}, flush=True)


if __name__ == "__main__":
    main()
