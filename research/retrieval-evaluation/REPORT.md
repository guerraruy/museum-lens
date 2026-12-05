# MuseumLens AI — Multilingual semantic retrieval evaluation

The best observed configuration was **`text-embedding-3-large` with 1,536 dimensions and one vector per record**. It retrieved an expected illustrated object in the first five positions for 67 of 69 queries and achieved **0.885** MRR@10. Fusion with BM25 reduced overall quality. Splitting long records also reduced evidence retrieval in the displayed passage. Supplementary records improved evidence coverage and lowered the rankings of illustrated objects when both competed. The calculated cost was **US$0.285943**, within the US$1.00 cap.

## Corpus and protocol

The experiment uses **2,000 illustrated records** and **700 supplementary records without open photographs** from the normalized caches of earlier investigations. The Smithsonian investigation supplied examples of evidence and query types. The approved prototype supplied the three languages and context of use. [Collection sizing](../collection-sizing/REPORT.md) · [Collection expansion](../collection-expansion/REPORT.md) · [Smithsonian investigation](../smithsonian/REPORT.md) · [Approved prototype](../../prototype/README.md)

Of the illustrated records, 1,000 are from the Smithsonian (NMAH and NASM) in English, and 1,000 are from the Deutsches Museum in German. The supplementary records comprise 620 from the Smithsonian and 80 from the Deutsches Museum. The selection starts from group A for browsing and group B without open photos for evidence, using the earlier stages' rules. The catalog records open rights for the photographs. The selection reuses available image checks, including the exclusion of a Réaumur thermometer whose image service failed. Delivery and visual quality still require editorial verification for the 2,000 photographs.

The sample covers eight subject areas with 191 to 314 illustrated records per subject. Selection alternates subjects and narrative length bands. Among illustrated records, 499 have no narrative, 341 have 1–39 words, 418 have 40–119, 486 have 120–299, and 256 have 300 or more. Ties use a deterministic hash of the ID. Sampling allows at most five records per normalized title and 75 per series. The reference targets and a reserved set of 170 NASM records were included before filling the sample. Objects with a title and brief metadata, variants within one series, auxiliary parts, models, prototypes, replicas, and originals participate in the same searches. The manifest retains the source identity, institution, language, cataloged object nature, metadata license, and, where applicable, the visual resource's rights and credit. It includes one reference photograph per record. [Corpus manifest](corpus-manifest.jsonl)

The input text concatenates the title and catalog ID, type or classification, subjects, collection, people and organizations with their roles, qualified dates, places or materials when present, and narrative and technical notes. Labels are specific to each source. The script reuses the EDAN and LIDO projections that already removed notices, administrative notes, and repetitions. It strips residual HTML and deduplicates values within records. Identical texts shared by distinct records remain linked to each record. Structured dates, relationships, and actors remain accessible in the local research document. Deutsches Museum attribution uses the LIDO 2026Q2 edition under CC BY-SA 4.0, with selection, normalization, and field grouping identified as changes. Smithsonian metadata is CC0. [LIDO 2026Q2 edition](https://doi.org/10.5281/zenodo.23390321) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) · [CC0](https://creativecommons.org/publicdomain/zero/1.0/)

The 28 intents have natural versions in English, Italian, and Brazilian Portuguese, totaling **84 queries**. The partial relevance reference was fixed before ranking inspection, with records, verbatim excerpts, and criteria specific to each intent. There are 25 positive intents, with known illustrated targets for 23 and exclusively supplementary targets for two. Three controls cover ambiguity, out-of-scope subject matter, and insufficient evidence with explicit counterevidence. The initial comparison uses the 69 queries with known illustrated targets. The evidence analysis uses 75 queries with targets in either role, retaining the same denominators for the illustrated and expanded corpora. The later audit is recorded separately and applied equally to the configurations. [Queries and reference judgments](queries.json)

Search computes exact cosine similarity with NumPy `float32` matrices, breaking ties by ID. Hit@5, Hit@10, MRR@10, and known target at rank one use the partial reference. Evidence coverage measures the fraction of **expected** facets present among the top ten retrieved objects, first in the source record and then in the passage actually inspected. For a full record, the passage is its first 450 tokens, a deliberately fixed rule that makes evidence location comparable. Selective passages retain the field, note and paragraph indexes, and character offsets in the normalized text. Directional metrics distinguish the mixed corpus, where both languages compete for ranking, from a diagnostic view filtered by document language. Exploratory intervals for MRR differences use 4,000 paired resamples by intent, keeping the three translations together.

## Cost and dimensional equivalence

As of the December 5, 2026 consultation, the standard price per million input tokens was US$0.02 for `text-embedding-3-small` and US$0.13 for `text-embedding-3-large`. The API accepts `dimensions` for generation 3. Default dimensions are 1,536 and 3,072, respectively. Both models responded at the 512 and 1,536 dimensions used here. [Small model](https://developers.openai.com/api/docs/models/text-embedding-3-small) · [Large model](https://developers.openai.com/api/docs/models/text-embedding-3-large) · [Embedding guide](https://developers.openai.com/api/docs/guides/embeddings)

The plan counted `cl100k_base` tokens locally. The illustrated corpus totals 716,830 tokens and the queries total 2,005. The plan reserved 256,461 tokens for new chunks and 284,251 for supplementary records. Two scenarios were presented before the first call, US$0.179 with validated truncation and up to US$0.286 with four direct passes plus the later phases. The authorized cap was US$1.00. The largest illustrated record had 7,391 tokens and the largest supplementary record had 1,988.

The official guide describes prefix truncation with renormalization. For each model, we checked 13 inputs covering English and German records of different lengths and three query languages. The renormalized 512-dimensional prefix from the 1,536-dimensional vector had minimum cosine similarities of 0.9999982 for small and 0.9999998 for large with the direct vectors. The maximum per-component error was 0.000266 and 0.000218, respectively, compared with direct `float32` output, above the 0.00001 tolerance. The experiment ran all four configurations directly. Calibration batches were reused.

The 165 completed batches processed **3,416,052 tokens** according to the API usage field, in agreement with the local count. The initial comparison cost **US$0.215651** including calibration. New chunks cost **US$0.033340**, and supplementary records cost **US$0.036953**. BM25, RRF, and the audit ran locally. The total is reported tokens multiplied by published prices. Actual provider billing was not verified. [Cost plan](cost-plan.json) · [Aggregated call record](results.json)

## Models and dimensions

Results on the illustrated corpus use 69 queries from the fixed reference. “Top” indicates a known target in first position. Local p50/p95 latency includes cosine computation, sorting, and collection of the local result views, with the matrix resident and no network calls.

| Config. | Model | Dimensions | Top | Hit@5 | Hit@10 | MRR@10 | Vector MB | Local p50/p95 |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| A | `text-embedding-3-small` | 512 | 73.9% | 85.5% | 94.2% | 0.796 | 4.10 | 0.88 / 1.33 ms |
| B | `text-embedding-3-small` | 1,536 | 71.0% | 88.4% | 92.8% | 0.790 | 12.29 | 1.41 / 2.04 ms |
| C | `text-embedding-3-large` | 512 | 78.3% | 97.1% | 97.1% | 0.856 | 4.10 | 0.92 / 1.45 ms |
| D | `text-embedding-3-large` | 1,536 | 82.6% | 97.1% | 97.1% | **0.885** | 12.29 | 1.34 / 1.92 ms |

Large at 512 dimensions matched the top-five target recall using one third of the space. Large at 1,536 put a known target first for 57 queries, compared with 54 at 512. The 0.029 MRR gain over C is small relative to sampling uncertainty. The paired interval for D minus C runs from −0.021 to +0.086. The difference exceeded the 0.025 loss tolerance in the selection rule fixed before inspecting the rankings. The rule also limited losses to five percentage points in Hit@5 and 0.085 in MRR for each language or language pair with at least five queries. Both dimensions cost the same through the API for the same text. Higher dimensions increase space and local computation.

The subsequent audit reviewed 72 additional candidates drawn from the top result of the eight variants in all three languages across 13 predefined intents. Records were presented without a system label, rank, or score. Twelve were judged clearly relevant, 16 partially relevant, and 44 irrelevant. New illustrated relay targets bring the expanded reference to 72 illustrated-object queries. MRRs for A, B, C, and D become 0.840, 0.838, 0.911, and 0.934, respectively. D remains first. For the English sky observation query, the Hopkins ultraviolet telescope ranked first under D and was validated by the description of its use in flight. Its absence from the original reference left CRISTA, in fourth position, as the first known target. [Relevance audit](relevance-audit.json) · [Hopkins telescope](https://n2t.net/ark:/65665/nv90f5230d4-4c99-44da-8729-03fd13062406)

## Performance across languages

| Config. | MRR@10, English queries | Italian | Brazilian Portuguese |
| --- | ---: | ---: | ---: |
| A | 0.813 | 0.775 | 0.800 |
| B | 0.854 | 0.740 | 0.775 |
| C | **0.913** | 0.812 | 0.844 |
| D | 0.906 | **0.859** | **0.891** |

Large at 1,536 dimensions performed better in Italian and Brazilian Portuguese, gaining approximately 0.047 MRR over 512 in each language. For D, Hit@10 by language was 100% in English and 95.7% in Italian and Portuguese. The two cases without an expected illustrated target in the top ten were versions of the same query on replacements in aircraft and engines.

| Query → record | Intents with a target in that language | D MRR in mixed corpus | D Hit@10 in mixed corpus | D MRR filtered by record language |
| --- | ---: | ---: | ---: | ---: |
| English → English | 9 | 0.731 | 88.9% | 0.731 |
| English → German | 18 | 0.829 | 94.4% | 0.944 |
| Italian → English | 9 | 0.611 | 77.8% | 0.722 |
| Italian → German | 18 | 0.838 | 100.0% | 0.917 |
| Brazilian Portuguese → English | 9 | 0.667 | 77.8% | 0.741 |
| Brazilian Portuguese → German | 18 | 0.833 | 94.4% | 0.898 |

The German result also reflects intent and record composition. English and German correspond to different institutions. Eighteen intents have an illustrated German target and nine have an English target, with overlap. The mixed corpus answers the operational question of competition for ranking positions. The filtered view helps identify losses and is diagnostic only. For D, 57.6% of top-ten results for positive intents came from the German collection, 77.3% of lists included both institutions, and the mean was 9.81 distinct titles. The mean largest concentration in a single series per list was 3.55 items, using available classification or collection as a proxy for series.

## BM25 and hybrid search

The lexical baseline uses BM25 with `k1=1.2` and `b=0.75`, Unicode tokenization, lowercasing, diacritic removal, and a fixed list of query function words in three languages. RRF fusion sums contributions from the first 50 results in each list with a constant of 60 and equal weights. The scripts record the word list and all parameters. The test uses the same text input and excludes aliases, stemming, expansion, and translation.

| Strategy, illustrated corpus | Hit@5 | Hit@10 | MRR@10 | Facets in retrieved passage |
| --- | ---: | ---: | ---: | ---: |
| BM25 | 59.4% | 63.8% | 0.487 | 59.9% |
| Semantic D | **97.1%** | **97.1%** | **0.885** | **90.6%** |
| RRF | 84.1% | 91.3% | 0.728 | 84.1% |

RRF lost 0.157 MRR relative to D, with a paired interval of −0.270 to −0.045. Names of people, manufacturers, and models still have lexical value. In English, RRF brought the Curtiss engine from fourth to first in the question about replacements due to engineering problems and improved English → English from 0.731 to 0.889. In the same corpus it lowered English → German from 0.829 to 0.431. In Italian, the acronym IBM brought an IBM/360 computer to the top of the tunneling microscopy question and pushed the microscope replica to third. The tested hybrid configuration added complexity and reduced overall quality. [Curtiss Challenger engine](https://n2t.net/ark:/65665/nv9a85efef3-ff17-4a45-891e-f3ba420f7893) · [Tunneling microscope](https://digital.deutsches-museum.de/item/1993-432)

## Selective splitting of long records

The experiment split the 257 visually eligible records with more than 650 tokens and at least two possible chunks. The algorithm groups paragraphs and splits at sentence or word boundaries where necessary, with up to 410 body tokens and the title repeated in each chunk. Other records use the original vector. Each chunk points to its record ID and to fields and positions within that record. The highest chunk score determines object rank, and only the winning chunk enters the evidence evaluation.

| D strategy | Vectors | Illustrated MRR@10 | Illustrated Hit@10 | Facets in record | Facets in passage |
| --- | ---: | ---: | ---: | ---: | ---: |
| Full record | 2,000 | **0.885** | 97.1% | 92.8% | **90.6%** |
| Selective splitting | 2,573 | 0.873 | 97.1% | 92.8% | 84.8% |

Splitting added 573 vectors to the comparison index (+28.7%), bringing it to 15.81 MB. It required generating 830 chunk vectors, because 257 replaced full-record vectors. Among the top ten raw vectors, there were an average of 1.24 repeats of the same record beyond its first occurrence. Grouping by ID resolved duplication in the final list. Overall MRR fell by 0.012, with a paired interval of −0.039 to +0.014. Across the four intents whose fixed targets were split, MRR rose by 0.042, an exploratory signal based on few cases.

For the Portuguese and Italian queries on IBM's first tunneling microscope, the full record and chunk ranked first. The beginning of the record located the limits of optics, and the winning chunk located the tunneling principle. That chunk missed the first fact. The case illustrates why object rank and displayed evidence need separate evaluation. The tested selective splitting is unsuitable as the default for this collection. [Microscope replica record](https://digital.deutsches-museum.de/item/1993-432)

## Supplementary sources

| D strategy | MRR@10, illustrated objects | Hit@10, illustrated objects | Hit@10, any reference | MRR@10, any reference | Displayed facets, all roles | Illustrated results in top 10 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Illustrated records only | **0.885** | 97.1% | 89.3% | 0.814 | 74.0% | 100.0% |
| Illustrated and supplementary records | 0.781 | 97.1% | **97.3%** | 0.835 | **90.0%** | 64.4% |

The 700 supplementary records added 4.30 MB of raw vectors and improved passage facet coverage by **16 percentage points**. Across ten intents with a supplementary source in the fixed reference, at least one expected supplementary source appeared in the top ten for 27 of 30 queries. The MRR gain across both roles was 0.021, with an interval of −0.076 to +0.136. MRR for illustrated targets fell by 0.104, with an interval of −0.194 to −0.030. The result supports using supplementary sources for grounding and shows the cost to browsing when both roles compete in the same list.

- **New evidence.** The Zuse Z3 relay ranked first in all three languages after adding the supplementary record. Without supplementary records, the Zuse Z4 ranked first in Portuguese. The Z3 record documents that this type of relay was developed for telephone switching and used in the computer. That association remains tied to the Z3. [Z3 relay](https://digital.deutsches-museum.de/item/77863T1)
- **Comparison requiring two sources.** In Italian, the German industrial endoscope remained first and two distinct Smithsonian medical endoscopy capsules moved into second and third place. For the Portuguese Intel 4004 query, the technical Smithsonian record ranked first and moved the German illustrated records to second and third. Technical evidence belongs to the specimen in its source record. [Industrial endoscope](https://digital.deutsches-museum.de/item/1984-586) · [M2A capsule](https://n2t.net/ark:/65665/ng49ca746aa-a89d-704b-e053-15f76fa0b4fa) · [Smithsonian Intel 4004](https://n2t.net/ark:/65665/ng49ca746a5-4c34-704b-e053-15f76fa0b4fa)
- **Unhelpful competition.** ENIAC display tubes outranked the IBM 650 for the Portuguese query about early vacuum-tube computers. The record helps check the premise of another question but identifies tubes dating to after ENIAC's use. For the relay query, the audit also found illustrated models that already supported the explanation, such as Gray's relay. The supplementary benefit is clearest for gaps that remain after examining illustrated records. [ENIAC display tubes](https://n2t.net/ark:/65665/ng49ca746ab-aaac-704b-e053-15f76fa0b4fa) · [Gray's relay](https://n2t.net/ark:/65665/ng49ca746ab-8a01-704b-e053-15f76fa0b4fa)

## Successes, failures, and limitations

- **Cross-language success.** CRISTA took first place in English, Italian, and Portuguese, with similarities of 0.712, 0.662, and 0.647 under D and both facets retrieved, gas measurement and helium cooling. For the Italian search for vacuum-tube computers, D ranked the German IBM 650 first. Models A and C ranked IBM/360 first. The Zuse Z22 record retains computer and memory identification and lacks a description of its tubes. [CRISTA](https://digital.deutsches-museum.de/item/2004-718) · [IBM 650](https://digital.deutsches-museum.de/item/1987-84)
- **Evidence failure.** In the search for replaced components, D found the Curtiss engine in fourth place in English. In Italian and Brazilian Portuguese, neither of the two targets with documented replacement entered the top ten. The Portuguese version ranked a component first whose record discusses bird-strike damage, outside the requested condition. [Curtiss engine](https://n2t.net/ark:/65665/nv9a85efef3-ff17-4a45-891e-f3ba420f7893) · [Alpha Jet segment](https://digital.deutsches-museum.de/item/1997-179T2)
- **Ambiguity.** For “primeiras máquinas de Bell” (“Bell's earliest machines”), D prioritized Alexander Graham Bell's telephone in all three languages and left the Model 30 helicopter outside the top ten. BM25 found both readings in all three versions. Mixing in supplementary records placed a Bell Laboratories record first in Portuguese. Assigning a single meaning to the name would lose interpretations documented in the collection. [Experimental telephone](https://n2t.net/ark:/65665/ng49ca746a5-1e5f-704b-e053-15f76fa0b4fa) · [Bell Model 30](https://n2t.net/ark:/65665/nv945f0c72c-4599-4edd-9737-deae08e8385b)
- **Out of scope and insufficient evidence.** The query for Leonardo paintings returned a fire engine panel with a top score between 0.270 and 0.362 under D. This single painting control scored below the observed positive top scores for D. The question about the display tubes' use in the original ENIAC returned irrelevant components in the illustrated corpus, with top scores between 0.407 and 0.448 that overlap valid searches. The expanded corpus returned the counterevidence first in all three languages, with cosine similarities between 0.513 and 0.732. A high score can identify a record that refutes the premise. This control measures insufficient evidence in the illustrated list and retrieval of counterevidence using supplementary records. [Fire engine panel](https://n2t.net/ark:/65665/ng49ca746ac-5ed0-704b-e053-15f76fa0b4fa) · [ENIAC display tubes](https://n2t.net/ark:/65665/ng49ca746ab-aaac-704b-e053-15f76fa0b4fa)

The partial reference and single-reviewer audit do not support absolute precision or recall estimates. Intents were adapted to existing materials, and 52 reference IDs were explicitly included in the corpus. This favors coverage and makes the results unsuitable as a real-traffic performance estimate. The sample has few intents per topic and one control of each type. Intervals describe variability among intents in this sample. The 450-token inspection may underestimate the use of context in long records by systems that retrieve another passage from the full record. Latency measures only local operations and varies with hardware, BLAS, and load. [Full results and rankings](results.json)

## Approved configuration and follow-up evaluation

Use **`text-embedding-3-large` with 1,536 dimensions, `float32`, and one vector per complete record** as the next stage's baseline. Keep pure semantic search as the primary discovery ranking and distinguish illustrated and supplementary records by role and source ID. Limit browsing candidates to illustrated objects. Include both roles when seeking evidence and tie each claim to the specimen. Raw vectors for the illustrated set require only 12.29 MB at this scale and approximately 30.72 MB for 5,000 records. Large at 512 dimensions is the alternative if storage becomes a constraint, with equal Hit@5 and ranking losses primarily in Italian and Portuguese on this set.

The approved decisions adopt this initial configuration and distinguish browsing from grounding, preferably through filters on the same vector store. [Product decisions](PRODUCT-DECISIONS.md)

The initial comparison used 69 queries derived from 23 intents with illustrated targets. The next evaluation needs independent visitor queries and must assess the quality of RAG answers, including factual accuracy, faithfulness to sources, attribution to the correct specimen, and handling of insufficient evidence. Curation and image validation up to 5,000 objects, and the editorial format for presenting and citing supplementary sources, remain open.

## Reproduction

Start from the repository root with Python 3.11 and the previous stages' local caches available.

```sh
cd research/retrieval-evaluation
python3.11 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python prepare.py --replay
.venv/bin/python embeddings.py plan
```

The `--replay` mode rebuilds `.cache/documents.jsonl` from the frozen manifest and verifies identity, text hashes, and the verbatim reference evidence. It requires `../collection-sizing/.cache/candidates.jsonl` and `../collection-expansion/.cache/dm-records.jsonl`. Tokenization reuses `../collection-sizing/.cache/tokenizer` when available. The commands above run locally. Earlier reports document how to rebuild sources if needed on another machine.

To resume an authorized run, use the commands below in the same directory with the same `.cache/`. The key is read directly from the repository root's `.env.local`. The initial stage requests only missing vectors. The supplementary stage uses the configuration printed by `--select`, which was D in this run.

```sh
.venv/bin/python embeddings.py initial
OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 VECLIB_MAXIMUM_THREADS=1 .venv/bin/python evaluate.py --select
.venv/bin/python embeddings.py supplemental --config D
OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 VECLIB_MAXIMUM_THREADS=1 .venv/bin/python evaluate.py
.venv/bin/python embeddings.py ledger
```

With a complete cache, run `prepare.py --replay` if the local projection is missing, then `evaluate.py` to recalculate rankings without the network. The SQLite table in `.cache/embeddings.sqlite` stores vectors by model, dimensions, and text SHA-256, and accounts for batches and API-reported tokens. The response and success state are written together. An interruption before acknowledging the response leaves the batch reservation in the cap and lets other work resume. Local timings vary between runs. Git ignores embeddings, projections, dependencies, and the virtual environment.
