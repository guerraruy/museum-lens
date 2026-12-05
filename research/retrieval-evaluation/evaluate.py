"""Measure exact cosine, BM25 and RRF against a fixed partial relevance reference."""
import argparse
import re
import time
import unicodedata
from collections import Counter, defaultdict
from statistics import median

import numpy as np

from embeddings import (CONFIGS, ENCODER, SNIPPET_TOKENS, Cache, chunk_pool, load_inputs,
                        token_count, tokens, unit)
from prepare import CACHE, HERE, digest, json_read, json_write, length_band

LIMIT = 10
RRF_DEPTH = 50
RRF_CONSTANT = 60
BOOTSTRAPS = 4000
LANGUAGES = ("en", "it", "pt-BR")
AUDIT = {"telescopes", "microscope-evolution", "pacing", "morse-bell", "relay", "early-computers",
         "microprocessors", "engineering-changes", "longitude", "z3-relay", "ambiguous-bell",
         "out-paintings", "insufficient-eniac"}
QUERY_STOP = set("""
 a an and are as can did do does for from had has how in is it of on or that the their to used was were
 what when where which who with would by whose let
 ai al alla alle che chi ci come con cui da dal dalla dei del della delle di e gli i il in la le lo
 ne nel nella o per si tra un una uno usato usata erano veniva venivano quali quale quanto
 ao aos as como com da das de do dos e ela ele em eram essa esse esta este foi foram na nas no nos
 o os ou para pela pelo por qual quais que se sobre sua suas seu seus um uma uns umas usava usado
 usados usada ajudavam permitiam
""".split())


def terms(text):
    folded = unicodedata.normalize("NFKD", text.casefold())
    folded = "".join(char for char in folded if not unicodedata.combining(char))
    return re.findall(r"[^\W_]+", folded)


class BM25:
    """Single-field BM25. The field is the same normalized full text used for embeddings."""
    def __init__(self, docs):
        self.ids = list(docs)
        lengths = []
        postings = defaultdict(list)
        for index, doc in enumerate(docs.values()):
            counts = Counter(terms(doc["text"]))
            lengths.append(sum(counts.values()))
            for term, frequency in counts.items():
                postings[term].append((index, frequency))
        averages = np.asarray(lengths, dtype=np.float64)
        self.length = 1.2 * (0.25 + 0.75 * averages / averages.mean())
        self.postings = {}
        for term, pairs in postings.items():
            pos, counts = np.asarray(pairs, dtype=np.intp).T
            idf = np.log1p((len(lengths) - len(pos) + 0.5) / (len(pos) + 0.5))
            self.postings[term] = (pos, idf * counts * 2.2 / (counts + self.length[pos]))

    def rank(self, query):
        scores = np.zeros(len(self.ids))
        for term in sorted(set(terms(query)) - QUERY_STOP):
            if term in self.postings:
                pos, weights = self.postings[term]
                scores[pos] += weights
        order = np.argsort(-scores, kind="stable")
        return [(self.ids[index], float(scores[index])) for index in order if scores[index] > 0]


def rrf(semantic, lexical):
    pooled = Counter()
    for ranking in (semantic, lexical):
        for rank, (key, _) in enumerate(ranking[:RRF_DEPTH], 1):
            pooled[key] += 1 / (RRF_CONSTANT + rank)
    return sorted(pooled.items(), key=lambda row: (-row[1], row[0]))


def measurable_rankings(rankings, pool, manifest):
    """Collapse chunk duplicates by max cosine and retain mixed and filtered views."""
    seen, subsets = set(), {"all": [], "en": [], "de": []}
    first_ten = []
    for key, score in rankings:
        ident = pool[key]["id"]
        lang = manifest[ident]["language"]
        if len(first_ten) < LIMIT:
            first_ten.append(ident)
        if ident not in seen:
            seen.add(ident)
            pair = (key, score)
            if len(subsets["all"]) < LIMIT:
                subsets["all"].append(pair)
            if len(subsets[lang]) < LIMIT:
                subsets[lang].append(pair)
        if all(len(matches) == LIMIT for matches in subsets.values()):
            break
    return subsets, len(first_ten) - len(set(first_ten))


def semantic_results(config, pool, manifest, queries, cache):
    model, dim = CONFIGS[config]
    cached = cache.vectors(model, dim)
    ids = list(sorted(pool))
    raw = np.vstack([cached[digest(pool[key]["text"])] for key in ids]).astype(np.float32, copy=False)
    matrix = unit(raw)
    qmatrix = unit(np.vstack([cached[digest(query)] for query in queries.values()]))
    rankings, timing, duplicates, lists = {}, {}, {}, {}
    for qid, query in zip(queries, qmatrix):
        start = time.perf_counter_ns()
        scores = matrix @ query
        order = np.argsort(-scores, kind="stable")
        # A small head suffices for RRF on the two-institution visual pool. Keep the
        # complete order available for the filtered views and for chunk collapse.
        ranked = [(ids[i], float(scores[i])) for i in order]
        subsets, duplicate = measurable_rankings(ranked, pool, manifest)
        timing[qid] = (time.perf_counter_ns() - start) / 1e6
        rankings[qid], duplicates[qid] = subsets, duplicate
        lists[qid] = ranked[:RRF_DEPTH]
    return {"ranks": rankings, "latency": timing, "duplicates": duplicates, "head": lists, "pool": pool}


def lexical_and_hybrid(semantic, visual, manifest, queries):
    lexical = {"pool": visual, "ranks": {}, "latency": {}, "duplicates": {}}
    hybrid = {"pool": visual, "ranks": {}, "latency": {}, "duplicates": {}}
    bm25 = BM25(visual)
    for qid, query in queries.items():
        start = time.perf_counter_ns()
        ranked = bm25.rank(query)
        lexical["ranks"][qid], _ = measurable_rankings(ranked, visual, manifest)
        mid = time.perf_counter_ns()
        fused = rrf(semantic["head"][qid], ranked)
        hybrid["ranks"][qid], _ = measurable_rankings(fused, visual, manifest)
        end = time.perf_counter_ns()
        lexical["latency"][qid] = (mid - start) / 1e6
        hybrid["latency"][qid] = semantic["latency"][qid] + (end - start) / 1e6
        lexical["duplicates"][qid] = hybrid["duplicates"][qid] = 0
    return lexical, hybrid


def first_tokens(text):
    encoded = tokens(text)
    return ENCODER.decode(encoded[:SNIPPET_TOKENS])


def subset_metrics(query_keys, rankings, manifest, snippets, truth, filters):
    evidence_values, reciprocal_ranks = [], []
    top1, top5, top10 = [], [], []
    for qid in query_keys:
        refs = {item["id"]: item for item in truth[qid] if filters(item["id"], manifest)}
        if not refs:
            continue
        rows = rankings[qid]
        positions = [pos for pos, (key, _) in enumerate(rows, 1)
                     if snippets[key][0] in refs]
        first = positions[0] if positions else LIMIT + 1
        top1.append(first == 1)
        top5.append(first <= 5)
        top10.append(first <= 10)
        reciprocal_ranks.append(1 / first if first <= LIMIT else 0)
        expected = {ev["facet"] for ref in refs.values() for ev in ref.get("evidence", [])}
        if expected:
            available, surfaced = set(), set()
            for key, _ in rows:
                ident, snippet = snippets[key]
                if ident in refs:
                    for ev in refs[ident].get("evidence", []):
                        available.add(ev["facet"])
                        if ev["literal"].casefold() in snippet.casefold():
                            surfaced.add(ev["facet"])
            evidence_values.append((len(available) / len(expected), len(surfaced) / len(expected)))
    n = len(top1)
    if not n:
        return {"n": 0}
    return {"n": n, "known_top1": sum(top1) / n, "hit5": sum(top5) / n, "hit10": sum(top10) / n,
            "mrr10": sum(reciprocal_ranks) / n,
            "evidence_n": len(evidence_values),
            "expected_facets_available_at10": float(np.mean([v[0] for v in evidence_values])) if evidence_values else None,
            "expected_facets_surfaced_at10": float(np.mean([v[1] for v in evidence_values])) if evidence_values else None}


def make_truth(intents, additions=()):
    accepted = defaultdict(list)
    for row in additions:
        if row["grade"] == "relevant":
            accepted[row["intent"]].append(row)
    return {f"{q['id']}/{lang}": q["references"] + accepted[q["id"]]
            for q in intents if q["status"] == "positive" for lang in q["queries"]}


def measure(run, manifest, intents, additions=()):
    main, truth = run["ranks"], make_truth(intents, additions)
    all_keys = list(truth)
    snippets = {key: (doc["id"], first_tokens(doc["text"])) for key, doc in run["pool"].items()}

    def aggregate(view, keys, role=None, doc_lang=None):
        return subset_metrics(keys, view, manifest, snippets, truth,
                              lambda key, m: (role is None or m[key]["mode"] == role)
                              and (doc_lang is None or m[key]["language"] == doc_lang))

    # Index the three views separately. For directional metrics report both a mixed
    # index and an oracle filter. The latter is diagnostic and supplies its own top ten.
    views = {scope: {qid: results[scope] for qid, results in main.items()} for scope in ("all", "en", "de")}
    langs = {lang: [qid for qid in all_keys if qid.endswith("/" + lang)] for lang in LANGUAGES}
    themes = {q["theme"] for q in intents}
    mixed = views["all"]
    visual = {"overall": aggregate(mixed, all_keys, "visual"),
              "by_query_language": {lang: aggregate(mixed, keys, "visual") for lang, keys in langs.items()},
              "by_theme": {t: aggregate(mixed, [qid for qid in all_keys if qid.split("/")[0] in
                                               {q["id"] for q in intents if q["theme"] == t}], "visual")
                           for t in sorted(themes)},
              "by_pair": {f"{lang}->{dest}": {"mixed_index": aggregate(mixed, keys, "visual", dest),
                                            "filtered_index": aggregate(views[dest], keys, "visual", dest)}
                          for lang, keys in langs.items() for dest in ("en", "de")}}
    top_ten = [[manifest[snippets[key][0]] for key, _ in main[qid]["all"]] for qid in all_keys]
    counts = Counter(row["institution"] for rows in top_ten for row in rows)
    hit_count = sum(map(len, top_ten))
    diversity = {"institution_share_top10": {key: val / hit_count for key, val in sorted(counts.items())},
                 "visual_share_top10": sum(row["mode"] == "visual" for rows in top_ten for row in rows) / hit_count,
                 "two_institutions_top10": np.mean([len({row["institution"] for row in rows}) == 2 for rows in top_ten]).item(),
                 "average_distinct_titles_top10": np.mean([len({row["title"].casefold() for row in rows}) for rows in top_ten]).item(),
                 "average_largest_number_from_same_series_top10": np.mean([
                     max(Counter(row["series"] for row in rows if row["series"]).values(), default=0) for rows in top_ten
                 ]).item(),
                 "average_raw_duplicate_objects_top10": float(np.mean([run["duplicates"][qid] for qid in all_keys]))}
    elapsed = list(run["latency"].values())
    return {"visit": visual, "all_reference_roles": aggregate(mixed, all_keys),
            "complement_reference_only": aggregate(mixed, all_keys, "text"),
            "diversity": diversity, "latency_ms": {"p50": median(elapsed), "p95": float(np.quantile(elapsed, .95))}}


def choose_config(metrics):
    ordered = sorted(metrics, key=lambda x: (-metrics[x]["visit"]["overall"]["mrr10"], x))
    best = metrics[ordered[0]]["visit"]

    def near(config):
        candidate = metrics[config]["visit"]
        overall = best["overall"]
        if candidate["overall"]["mrr10"] < overall["mrr10"] - .025:
            return False
        if candidate["overall"]["hit5"] < overall["hit5"] - .05:
            return False
        groups = [*( (best["by_query_language"][lang], candidate["by_query_language"][lang])
                    for lang in LANGUAGES),
                  *( (row["mixed_index"], candidate["by_pair"][name]["mixed_index"])
                     for name, row in best["by_pair"].items())]
        return all(gold["n"] < 5 or alt["mrr10"] >= gold["mrr10"] - .085 for gold, alt in groups)

    eligible = [config for config in CONFIGS if near(config)]
    return {"best_measured": ordered[0], "selected": eligible[0], "eligible": eligible,
            "criteria": {"mrr10_max_loss": .025, "hit5_max_loss": .05,
                         "mrr10_max_loss_by_query_language_or_mixed_pair": .085,
                         "min_group_queries": 5, "preference": list(CONFIGS)}}


def find_mrr(run, key, targets):
    return next((1 / pos for pos, (piece, _) in enumerate(run["ranks"][key]["all"], 1)
                 if run["pool"][piece]["id"] in targets), 0.)


def paired(first, second, intents, manifest, role, only=None):
    differences = []
    for intent in intents:
        if intent["status"] != "positive" or only is not None and intent["id"] not in only:
            continue
        targets = {ref["id"] for ref in intent["references"] if (role is None or manifest[ref["id"]]["mode"] == role)}
        if targets:
            values = [find_mrr(second, f"{intent['id']}/{lang}", targets) -
                      find_mrr(first, f"{intent['id']}/{lang}", targets) for lang in LANGUAGES]
            differences.append(np.mean(values))
    differences = np.array(differences)
    rng = np.random.default_rng(20261205)
    boot = np.mean(rng.choice(differences, size=(BOOTSTRAPS, len(differences))), axis=1)
    return {"intent_count": len(differences), "delta_mrr10": np.mean(differences).item(),
            "interval_percentile_95": np.quantile(boot, [.025, .975]).tolist()}


def build_pool(runs, intents, manifest, docs):
    """Pooled rank-one review, with ordering unrelated to systems or scores."""
    pool = defaultdict(set)
    for intent in intents:
        if intent["id"] not in AUDIT:
            continue
        fixed = {row["id"] for row in intent["references"]}
        for lang in LANGUAGES:
            for run in runs.values():
                top = run["ranks"][f"{intent['id']}/{lang}"]["all"][:1]
                pool[intent["id"]].update(run["pool"][key]["id"] for key, _ in top
                                           if run["pool"][key]["id"] not in fixed)
    output = {}
    for ident, candidates in sorted(pool.items()):
        output[ident] = [{"id": key, "title": manifest[key]["title"], "source": manifest[key]["source"],
                          "mode": manifest[key]["mode"], "text": docs[key]["text"][:1500]}
                         for key in sorted(candidates, key=lambda key: digest(ident + key))]
    json_write(CACHE / "review-pool.json", output)
    return output


def evidence_locations(doc, literal):
    locations = []
    if literal.casefold() in doc["header"].casefold():
        locations.append({"kind": "header"})
    for section in doc["sections"]:
        match = re.search(re.escape(literal), section["text"], flags=re.I)
        if match:
            source = {key: section[key] for key in ("field", "note", "paragraph", "language")}
            locations.append(source | {"start": match.start(), "end": match.end()})
    return locations


def snippets_and_rankings(run, intents, manifest, review, originals):
    docs = run["pool"]
    excerpts = {key: first_tokens(doc["text"]) for key, doc in docs.items()}
    reviewed = {(row["intent"], row["id"]): row for row in review}
    references = [ref for intent in intents for ref in intent["references"]] + list(review)
    evidence_index = {
        (ref["id"], ev["literal"]): evidence_locations(originals[ref["id"]], ev["literal"])
        for ref in references for ev in ref.get("evidence", [])
    }
    output = {}
    for intent in intents:
        refs = {r["id"]: r for r in intent["references"]}
        query_id = intent["id"]
        for lang in LANGUAGES:
            qid = f"{query_id}/{lang}"
            output[qid] = {"raw_duplicate_objects_top10": run["duplicates"][qid], "views": {}}
            for scope, ranking in run["ranks"][qid].items():
                rows = []
                for key, score in ranking:
                    doc = docs[key]
                    ident = doc["id"]
                    item = manifest[ident]
                    ref = refs.get(ident)
                    manual = reviewed.get((query_id, ident), {})
                    known = "contraprova" if intent["status"] == "insufficient" else "fixa"
                    row = {"id": ident, "score": round(score, 8), "language": item["language"],
                           "institution": item["institution"], "mode": item["mode"],
                           "judgment": known if ref else manual.get("grade", "unjudged")}
                    if "locations" in doc:
                        row["chunk"] = key
                        row["locations"] = doc["locations"]
                    if scope == "all":
                        row["excerpt"] = re.sub(r"\s+", " ", excerpts[key])[:260]
                    evidence = (ref or manual).get("evidence", [])
                    if evidence:
                        row["expected_evidence"] = [ev | {
                            "surfaced": ev["literal"].casefold() in excerpts[key].casefold(),
                            "source_locations": evidence_index[(ident, ev["literal"])],
                        } for ev in evidence]
                    rows.append(row)
                output[qid]["views"][scope] = rows
    return output


def output_results(path, data, rankings):
    temporary = path.with_suffix(".tmp")
    import json
    with temporary.open("w", encoding="utf-8") as file:
        raw = json.dumps(data, ensure_ascii=False, indent=2)
        file.write(raw[:-2] + ',\n  "rankings": {\n')
        for s, (name, qrows) in enumerate(rankings.items()):
            if s:
                file.write(",\n")
            file.write(f'    {json.dumps(name)}: {{\n')
            for i, (qid, row) in enumerate(qrows.items()):
                if i:
                    file.write(",\n")
                file.write(f'      {json.dumps(qid)}: {json.dumps(row, ensure_ascii=False, separators=(",", ":"))}')
            file.write("\n    }")
        file.write("\n  }\n}\n")
    temporary.replace(path)


def evaluate(only_initial):
    manifest, visual, extra, queries, intents = load_inputs()
    cache = Cache()
    runs = {name: semantic_results(name, visual, manifest, queries, cache) for name in CONFIGS}
    metrics = {name: measure(run, manifest, intents) for name, run in runs.items()}
    decision = choose_config(metrics)
    selected = decision["selected"]
    json_write(CACHE / "selection.json", decision)
    base = runs[selected]
    runs["bm25"], runs["rrf"] = lexical_and_hybrid(base, visual, manifest, queries)
    if only_initial:
        for name in ("bm25", "rrf"):
            metrics[name] = measure(runs[name], manifest, intents)
        for name, row in metrics.items():
            print(name, row["visit"]["overall"])
        print("Selected:", selected)
        return
    chunks = chunk_pool(visual)
    runs["chunks"] = semantic_results(selected, chunks, manifest, queries, cache)
    runs["complements"] = semantic_results(selected, {**visual, **extra}, manifest, queries, cache)
    pooled = build_pool(runs, intents, manifest, {**visual, **extra})
    review_path = HERE / "relevance-audit.json"
    review = json_read(review_path)["judgments"] if review_path.exists() else []
    if review:
        expected = {(q, r["id"]) for q, rows in pooled.items() for r in rows}
        if {(r["intent"], r["id"]) for r in review} != expected or len(review) != len(expected):
            raise ValueError("Audit does not match the pooled candidates.")
        all_docs = visual | extra
        for row in review:
            ident = row["id"]
            if row["role"] != manifest[ident]["mode"] or any(
                evidence["literal"].casefold() not in all_docs[ident]["text"].casefold()
                for evidence in row.get("evidence", [])
            ):
                raise ValueError(f"Incorrect source or evidence in audit: {row['intent']} / {ident}")
    supplements = {name: measure(runs[name], manifest, intents) for name in ("bm25", "rrf", "chunks", "complements")}
    all_metrics = metrics | supplements
    touched = {r["id"] for r in chunks.values() if "locations" in r}
    affected = {q["id"] for q in intents if any(ref["id"] in touched for ref in q["references"])}
    result = {
        "configurations": {name: {"model": model, "dimensions": dim} for name, (model, dim) in CONFIGS.items()},
        "decision": decision,
        "corpus_summary": {role: {
            "records": len(source), "by_unit": dict(Counter(manifest[key]["unit"] for key in source)),
            "by_theme": dict(Counter(manifest[key]["theme"] for key in source)),
            "narrative_word_bands": dict(Counter(length_band(manifest[key]["narrative_words"]) for key in source)),
            "distinct_titles": len({manifest[key]["title"].casefold() for key in source}),
            "metadata_nature_counts": dict(Counter(
                entry for key in source for entry in manifest[key]["nature"]
            ).most_common(20)),
            } for role, source in {"visual": visual, "complementary": extra}.items()},
        "calibration": json_read(CACHE / "calibration.json"),
        "cost_plan": json_read(HERE / "cost-plan.json"), "billing_is_provider_confirmed": False,
        "request_ledger": cache.ledger(),
        "metrics_fixed_reference": all_metrics,
        "metrics_expanded_reference": {name: measure(run, manifest, intents, review) for name, run in runs.items()}
        if review else None,
        "audit_pool_count": sum(map(len, pooled.values())),
        "paired": {
            "each_vs_selected": {name: paired(base, runs[name], intents, manifest, "visual")
                                 for name in CONFIGS if name != selected},
            "rrf_vs_semantic": paired(base, runs["rrf"], intents, manifest, "visual"),
            "chunks_vs_whole": paired(base, runs["chunks"], intents, manifest, "visual"),
            "chunks_with_chunked_reference": paired(base, runs["chunks"], intents, manifest, "visual", affected),
            "complements_vs_visual_objects": paired(base, runs["complements"], intents, manifest, "visual"),
            "complements_vs_visual_all_roles": paired(base, runs["complements"], intents, manifest, None),
        },
        "chunk_assessment": {"chunks_created_for": len(touched), "chunked_pool_vectors": len(chunks),
                             "whole_pool_vectors": len(visual), "new_vectors": sum("locations" in r for r in chunks.values())},
        "raw_f32_bytes": {name: len(visual) * dimensions * 4 for name, (_, dimensions) in CONFIGS.items()},
    }
    originals = visual | extra
    rankings = {name: snippets_and_rankings(run, intents, manifest, review, originals)
                for name, run in runs.items()}
    output_results(HERE / "results.json", result, rankings)
    print("Selected:", selected, "| audit pool:", result["audit_pool_count"], "| results.json written")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--select", action="store_true", help="Compare A–D, select a configuration, and measure BM25 and RRF locally.")
    evaluate(parser.parse_args().select)
