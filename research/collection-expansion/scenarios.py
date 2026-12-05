"""Model public visual allocations from the censuses; count tokens locally."""
import hashlib
import json
import os
from collections import Counter, defaultdict, deque

from collect import CACHE, ROOT, write_json

PLANS = {2000:1000, 5000:1500, 10000:1750, 25000:1800, 50000:1800, 100000:1800}
DIMS = (256,512,768,1024,1536)
TITLE_CAP, DM_CLASS_CAP = 8, 350
SI_SERIES_CAP = 80


def ranking(records):
    queues = defaultdict(list)
    for record in records:
        queues[record["primary"]].append(record)
    for name in queues:
        rows = queues[name]
        rows.sort(key=lambda r: ("C" not in r["flags"], "B" not in r["flags"], not r.get("date"),
                                 -min(r["words"],350), hashlib.blake2s(r["id"].encode(),digest_size=8).digest()))
        queues[name]=deque(rows)
    while queues:
        for name in sorted(queues):
            yield queues[name].popleft()
            if not queues[name]:
                del queues[name]


def diversify(records, max_series):
    titles, series = Counter(), Counter()
    output = []
    for record in ranking(records):
        title, family = record["title_key"], record.get("series")
        if titles[title]>=TITLE_CAP or (family and series[family]>=max_series):
            continue
        titles[title]+=1
        if family:
            series[family]+=1
        output.append(record)
    return output


def dm_pool(file):
    rows = []
    with file.open() as stream:
        for line in stream:
            record = json.loads(line)
            if "A" not in record["flags"]:
                continue
            photo = next(a for a in record["assets"] if a["type"]=="image" and a["open"])
            core={
                "institution":record["institution"], "id":record["id"], "inventory":record["inventory"],
                "source":record["source"],"title":record["title"],"language":record["language"],
                "metadata_license":record["metadata_license"],"dates":record["dates"],"actors":record["actors"],
                "nature":record["nature"],"materials":record["materials"],"subjects":record["subjects"],
                "original_classification":record["classification"],"themes":record["themes"],"image":photo,
                "notes":record["notes"],
            }
            rows.append({"primary":record["primary"],"id":"dm:"+record["id"],"unit":"DM","flags":record["flags"],
                         "date":"date" in record["flags"],"words":record["context_words"],
                         "title_key":record["title_key"],"series":record["classification"],"core":core})
    return rows


def edan_pool(file, prior):
    rows = []
    with file.open() as stream:
        for line in stream:
            record=json.loads(line)
            if "A" not in record["flags"]:
                continue
            primary=min(record["themes"],key=lambda t:(prior["themes"][t]["total"]["A"],t))
            core={key: record[key] for key in ("id","unit","title","source","dates","themes","nature","photos","notes")}
            core["photos"]=core["photos"][:1]
            core.update({"institution":"Smithsonian Institution","language":"en","metadata_license":"CC0 1.0",
                         "actors":record["makers"],"subjects":record["topics"],"types":record["types"]})
            rows.append({"primary":primary,"id":"si:"+record["id"],"unit":record["unit"],"flags":record["flags"],
                         "date":"date_useful" in record["flags"],"words":record["words"],"title_key":record["title_key"],
                         "series":record.get("series"),"core":core})
    return rows


def word_range(n):
    return "0" if not n else "1-39" if n<40 else "40-119" if n<120 else "120-299" if n<300 else "300+"


def size_record(record, encoder):
    core=record["core"]
    header=[core["title"]]
    for key in ("original_classification","types","dates","actors","subjects","materials"):
        if core.get(key):
            header.append(json.dumps(core[key],ensure_ascii=False,separators=(",",":")))
    notes="\n".join(n["value"] if isinstance(n,dict) else n[1] for n in core["notes"])
    text="\n".join([*header,notes])
    tokens=encoder.encode_ordinary(text)
    narrative=encoder.encode_ordinary(notes)
    chunks = [narrative[start:start+448] for start in range(0,len(narrative),384)
              if start==0 or start+64<len(narrative)]
    if len(tokens)<=512 or len(chunks)<2:
        hybrid=(1,min(8191,len(tokens)))
    else:
        prefix=len(encoder.encode_ordinary(core["title"]+"\n"))
        hybrid=(len(chunks),sum(prefix+len(c) for c in chunks))
    return {"metadata_bytes":len(json.dumps(core,ensure_ascii=False,separators=(",",":")).encode())+1,
            "text_bytes":len(text.encode()),"tokens_one":min(8191,len(tokens)),
            "vectors_chunk":hybrid[0],"tokens_chunk":hybrid[1]}


def summarize_scenario(selection, encoder, memo):
    metrics=Counter()
    for r in selection:
        if r["id"] not in memo:
            memo[r["id"]]=size_record(r,encoder)
        metrics.update(memo[r["id"]])
    for name,vectors in (("one",len(selection)),("chunk",metrics["vectors_chunk"])):
        metrics[f"vectors_{name}"]=vectors
    quality=Counter(flag for row in selection for flag in row["flags"] if flag in {"A","B","C"})
    licences=Counter("CC BY-SA 4.0" if row["unit"]=="DM" else "CC0 1.0" for row in selection)
    return {"visual_records":len(selection),"image_coverage_by_inventory":1.0,
            "by_unit":dict(Counter(r["unit"] for r in selection)),
            "by_primary_theme":dict(Counter(r["primary"] for r in selection)),
            "by_original_language":dict(Counter(r["core"]["language"] for r in selection)),
            "quality":quality,"narrative_word_ranges":dict(Counter(word_range(r["words"]) for r in selection)),
            "distinct_title_keys":len({r["title_key"] for r in selection}),"image_licenses":licences,
            "measurements":metrics,
            "raw_vector_bytes_float32":{kind:{str(dim):metrics[f"vectors_{kind}"]*dim*4 for dim in DIMS}
                                         for kind in ("one","chunk")}}


def publish_statistics(scenarios, prior):
    dm=json.loads((CACHE/"dm-stats.json").read_text())
    si=json.loads((CACHE/"si-stats.json").read_text())
    audit_file=CACHE/"image-checks.json"
    audits=json.loads(audit_file.read_text()) if audit_file.exists() else None
    observed_licenses=dm["image_record_counts_by_license"]
    dm["image_record_counts_by_license"]={key:observed_licenses.get(key,0) for key in
        ("CC0 1.0","PDM 1.0","CC BY 4.0","CC BY-SA 4.0","restricted","unknown")} | observed_licenses
    dm["resolution_direct_full_census"]=None
    dm["narrative_rights_scope"]="LIDO record license, no independent node-level license observed"
    total=prior["totals"]["potentially_relevant_unique"]
    output={
        "study_date":"2026-12-05", "license_labels_are_asset_declarations":True,
        "study_design":{"deutsches_museum":"full pinned LIDO archive census",
                        "additional_smithsonian":"5 fixed whole EDAN shards per unit and prior scoped API observations",
                        "europeana":"documentation only; no queries or counts; excluded from scenarios",
                        "visual_audit":"stratified first-asset technical checks and purposive curation, no population extrapolation"},
        "deutsches_museum":dm,
        "smithsonian_prior":{"file":"../collection-sizing/statistics.json",
            "unique_records":prior["totals"]["raw_unique"]["records"],
            "relevant_unique":total["records"],"image_cc0_candidates":total["image_cc0"],
            "A":total["A"],"B_with_photo":total["B_with_photo"],"C":total["C"],
            "B_without_photo":total["B_without_photo"]},
        "smithsonian_additional":si,
        "direct_checks":audits,
        "scenarios":scenarios,
    }
    write_json(ROOT/"statistics.json",output)


def main():
    from tiktoken import get_encoding
    prior=json.loads((ROOT.parent/"collection-sizing"/"statistics.json").read_text())
    path=ROOT.parent/"collection-sizing"/".cache"/"candidates.jsonl"
    dm=dm_pool(CACHE/"dm-records.jsonl")
    si=edan_pool(path,prior) if path.exists() else []
    dm_div=diversify(dm,DM_CLASS_CAP)
    si_div=diversify(si,SI_SERIES_CAP)
    os.environ.setdefault("TIKTOKEN_CACHE_DIR",str(CACHE/"tokenizer"))
    enc=get_encoding("cl100k_base")
    memo,plans={},{}
    for size, desired_si in PLANS.items():
        n_si=min(desired_si,len(si_div))
        n_dm=size-n_si
        if n_dm>len(dm_div):
            plans[str(size)]={"status":"unsupported_with_editorial_caps","required_DM":n_dm,"available_DM":len(dm_div),
                              "shortfall":n_dm-len(dm_div)}
            continue
        selection = si_div[:n_si]+dm_div[:n_dm]
        plans[str(size)]={"status":"plausible_subject_to_editorial_and_asset_checks",
                          **summarize_scenario(selection,enc,memo)}
    result={"method":"Measured UTF-8 bytes and local cl100k_base. A-only, deterministic round-robin per theme; C and B prioritized. No unillustrated records. Class caps are exploratory, not estimates of review precision.",
            "caps":{"title":TITLE_CAP,"dm_fasy_exact":DM_CLASS_CAP,"si_flagged_series":SI_SERIES_CAP},
            "switched_to_DM_only_due_to_missing_stage_3_cache":not path.exists(),
            "before_caps":{"DM":len(dm),"SI":len(si)},"after_caps":{"DM":len(dm_div),"SI":len(si_div)},
            "plans":plans}
    write_json(CACHE/"scenarios.json",result)
    publish_statistics(result, prior)
    print({k:(v.get("by_unit"),v.get("shortfall")) for k,v in plans.items()},flush=True)


if __name__=="__main__":
    main()
