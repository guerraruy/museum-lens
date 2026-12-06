# Local collection and expansion estimate

## M6 local launch release

Release `local-8656081ace4d740b` contains **4,984 illustrated objects**, **503 complementary records**, and **14,952 localized presentations**, one per illustrated object in English, Italian, and Brazilian Portuguese. It includes every screened object. The retained release `local-6151377d00ab5072` shares its 2,426 records and source revisions with the launch release. All 12 editorial source revision hashes match.

| Primary theme | Illustrated SI | Illustrated DM | Complementary SI | Complementary DM |
| --- | ---: | ---: | ---: | ---: |
| Astronomy and space exploration | 118 | 434 | 56 | 1 |
| Physics and scientific instruments | 176 | 430 | 57 | 1 |
| Medicine and biology | 159 | 431 | 54 | 2 |
| Communication | 198 | 443 | 50 | 4 |
| Computing and mathematics | 172 | 452 | 47 | 17 |
| Transport and aviation | 241 | 386 | 60 | 18 |
| Navigation and timekeeping | 192 | 473 | 64 | 1 |
| Energy and industry | 228 | 451 | 56 | 15 |
| **Total** | **1,484** | **3,500** | **444** | **59** |

All 5,487 canonical documents have one `text-embedding-3-large` vector with 1,536 Float32 dimensions. M6 used 2,477 compatible vectors from the previous release and research cache, and added 3,010 new vectors. The complementary records remain in their original languages and carry no illustrated presentation.

A focused review checked eight of the resumed labels in all three visitor languages against their source facts. The final package corrects the Anzani engine's three-cylinder fan arrangement and identifies the brass timepiece as a piece worn around the neck. These edits use the existing presentation overrides and preserve the source texts, hashes, photographs and translations of the previous release. [Reviewed amendments](../scripts/collection/launch-overrides.json)

The launch release and retained release share a single set of **10,000 WebP derivatives totaling 521,957,474 bytes**. The earlier exclusions remain documented in the screening receipt. The isolated preview and its database remain available. Hosted infrastructure validation is scheduled for M7.

PostgreSQL validated all 5,487 entries in the activation transaction before moving the primary pointer to `local-8656081ace4d740b`. The previous release remains published and can be restored using `npm --prefix web run collection -- activate ../scripts/collection/.cache/discovery.json`. The local primary database occupies **182,269,619 bytes**, including the retained releases and other existing local history. It grew by 93,782,016 bytes from the pre-import measurement. Table sizes include TOAST.

| Primary PostgreSQL allocation | Bytes |
| --- | ---: |
| Stable records and source revisions, table storage | 28,418,048 |
| Localized presentations, table storage | 19,693,568 |
| Embeddings, table storage | 46,358,528 |
| All indexes on public relations | 48,807,936 |

Focused HTTP checks loaded Home with the new count, an Italian gallery page with the expanded German computing facet, and the Brazilian Portuguese Blériot record and its responsive WebP. Exact cosine retrieval used all 5,487 canonical vectors. Local service timings use one warm-up and ten sequential measurements per operation.

| Launch operation | p50 | p95 |
| --- | ---: | ---: |
| Homepage catalog data | 57 ms | 67 ms |
| Filtered gallery page and cards | 97 ms | 100 ms |
| Keyword search and cards | 601 ms | 686 ms |
| Exact cosine visual ranking | 77 ms | 94 ms |
| Exact cosine evidence ranking and passages | 91 ms | 174 ms |
| Exact cosine visual ranking with Computing and Deutsches Museum filters | 85 ms | 87 ms |

All four editorial exhibitions resolved with their original references in each locale. The focused Portuguese timekeeping question returned a grounded partial answer with three claims and six references. The previous release's cached result missed on the new release, and repeating the accepted result hit the new cache. The Portuguese astronomy exhibition passed validation with four stops and four references. The reviewed claims preserve the identity and scope of the cited museum objects. The checks settled **US$0.001001755** in the separate local development ledger, bringing its cumulative settled total to **US$0.024620730**. The production AI switch remained disabled.

## M6 launch preparation and catalog preview

During offline preparation, the `research` key reached its earlier US$1.00 provider limit. The isolated catalog preview, `local-ff3f188ccbd42e06`, made 3,663 illustrated objects and 503 complementary records available for review while the remaining work was pending. Discovery and personalized generation are disabled in that preview. The previous fully indexed release is `local-6151377d00ab5072`. All 2,426 records and vectors in that release carry forward exactly, including their localized presentations, media associations, and the 12 source revisions used by the four editorial exhibitions.

### Selection and review

The launch selection clears 3,010 additional photographs for a potential 4,984 illustrated objects. It uses the two existing museum projections and the canonical whole-record format. The review sought substantial descriptions, distinct objects within a series, qualified dates, and photographs with explicit resource rights. It included sparse records where the photographed specimen adds value. It strengthened periods and techniques in astronomy, timekeeping, communications, computing, and other collections identified during discovery and exhibition work. The Smithsonian pool yielded six additional astronomy objects against a provisional 22. Photo availability and duplicate checks account for the difference.

The catalog preview includes the 1,689 newly translated objects with settled responses. It has 10,989 presentations, with 3,663 each in English, Italian, and Brazilian Portuguese. The 51 reviewed complementary additions provide original-language evidence, including submarine and terrestrial communication methods, orbit calculation and tracking, clock and relay mechanisms, medical instrumentation, and electrical transmission. They reuse all 51 exact research vectors and have no presentations or media. The other 197 evaluated complementary sources were left out after screening for substantive novelty and reviewing context. Examples include repeated instrument descriptions, references without technical substance, and sources of limited relevance. [Complementary selection](../scripts/collection/launch-evidence.json)

| Primary theme | Illustrated SI | Illustrated DM | Complementary SI | Complementary DM |
| --- | ---: | ---: | ---: | ---: |
| Astronomy and space exploration | 118 | 428 | 56 | 1 |
| Physics and scientific instruments | 176 | 430 | 57 | 1 |
| Medicine and biology | 159 | 422 | 54 | 2 |
| Communication | 198 | 405 | 50 | 4 |
| Computing and mathematics | 172 | 125 | 47 | 17 |
| Transport and aviation | 240 | 126 | 60 | 18 |
| Navigation and timekeeping | 192 | 123 | 64 | 1 |
| Energy and industry | 228 | 121 | 56 | 15 |
| **Total** | **1,483** | **2,180** | **444** | **59** |

All included presentations passed the structured-output contract. A 32-image representative review covered both institutions and every theme. The factual review used original records and the submitted fields to check dates, makers, model status, and alt text. Editorial amendments restore the qualified Pepys attribution, distinguish Bronstrup's press from Ramage's design, assign the 1896 date to Langley's flight, identify the Lunar Reconnaissance Orbiter camera as a flight spare, and separate the SUMER qualification model from the instrument flown on SOHO. The canonical source text and revision hashes stayed intact. Some sparse records have short labels. [Reviewed amendments](../scripts/collection/launch-overrides.json)

Photo selection rejected 194 visual candidates. Of those, 156 would have repeated titles or concentrated a series, 15 reused a photograph, 19 encountered museum HTTP errors, and four photographs were too small. The preview excludes 1,321 translation inputs. At preview creation, 1,301 had pending reservations and 20 had rejected output. The pending count included two bounded retries that were subsequently reconciled as pre-inference refusals.

### Spending and recovery

The preparation project confirmed access to `gpt-6-luna` and `text-embedding-3-large`. Standard preflight counted 3,010 missing label bundles and 3,010 missing whole-record vectors. The estimate used 2,976,763 translation input tokens, an output ceiling of 1,956,500 tokens, and 1,249,502 embedding tokens. The projection was US$1.43836156, or US$1.79795195 with 25% headroom. The offline ledger carried US$0.41433389 settled from M1. [Luna pricing](https://developers.openai.com/api/docs/models/gpt-6-luna) · [Embedding pricing](https://developers.openai.com/api/docs/models/text-embedding-3-large)

| Offline accounting at the initial reconciliation | USD |
| --- | ---: |
| M6 settled from reported token usage | 0.47159150 |
| Cumulative offline settled, including M1 | 0.88592539 |
| Reservations released after proving two pre-inference refusals | 0.00196070 |
| Held M6 reservations for 1,299 unresolved attempts | 1.05479920 |
| Remaining from the additional M6 allowance after settlements and holds | 0.47360930 |

The audit matched two HTTP 429 `api_key_spend_limit_exceeded` messages in `launch-retry.log` to their retry payload hashes, request IDs and UTC timestamps in the ledger. Neither received an inference response or usage. The enforced limit refused them before inference. Their zero-charge adjustments preserve the original attempt rows, request IDs and reservation amounts. The 1,689 usable responses and 22 truncated responses keep their original reported charges. Among the 1,299 still-held attempts, 1,283 have a provider request ID without a recorded HTTP status or error code, and 16 lack a provider request ID. The earlier handler collapsed those failures into a generic error, so the exact onset of enforcement cannot be established from the log. Missing IDs and aggregate spend do not establish non-consumption. No additional attempt was proven never dispatched among the held rows. The other 20 bounded label retries and all 126 planned embedding batches had no ledger attempt and were never dispatched. [OpenAI error codes](https://developers.openai.com/api/docs/guides/error-codes) · [Spend limits and enforcement](https://developers.openai.com/api/docs/guides/spend-limits)

The offline runner now stops accepting new dispatches on explicit spending or authorization failures and records the provider status and bounded error code. It preserves completed work and settles each in-flight request against its own evidence. The pause persists across translation and embedding commands until acknowledged. A temporary rate-limit response is distinct from a financial pause, and the runner does not retry transport errors automatically. The online Budget Guard already disabled SDK retries and accounted for individual unknown attempts. It now also blocks new paid attempts in the affected accounting scope after a recorded provider spend or authorization failure. The existing usage `pending`, `reconcile` and `review` commands expose, settle and clear that block. The correction made zero paid calls.

At reconciliation, 1,321 label bundles and 3,010 illustrated vectors remained. The owner subsequently reported **US$1.17** in MuseumLens project expenditure and **US$1.20** in organization expenditure against a **US$100.00** organization limit for November 30 through December 6, 2026. The reported totals were 3,663 requests and 1,285 API errors. The project expenditure served as the conservative provider-side baseline for the **US$3.00** hard cap on the `research` key. The dashboard aggregates left the request-level ledger unchanged.

The owner replaced the internal M6 ceiling with **US$2.50 additional**, or **US$2.91433389 cumulatively** with the existing M1 ledger. At restart, **US$0.97360930** was available after settlements and holds. The resumed plan estimated 1,343,093 Luna input tokens, at most 955,080 Luna output tokens, and 1,249,502 embedding input tokens. Standard pricing yielded **US$0.77428456** at the planned output caps, or **US$0.96785570** with 25% headroom. The 1,299 authorized replacements retained their original scoped facts and received a 720-token cap and a concise-summary instruction. The 22 earlier truncations kept their approved 900-token retry cap. [Luna pricing](https://developers.openai.com/api/docs/models/gpt-6-luna) · [Embedding pricing](https://developers.openai.com/api/docs/models/text-embedding-3-large)

| Offline accounting after resumed preparation | USD |
| --- | ---: |
| 1,299 authorized label replacements | 0.35548370 |
| 22 bounded label retries | 0.00846850 |
| 3,010 document vectors in 126 embedding requests | 0.16243526 |
| **Additional settled after resumption** | **0.52638746** |
| **Total M6 settled** | **0.99797896** |
| Cumulative settled including M1 | 1.41231285 |
| Original reservations still held | 1.05479920 |
| **Remaining M6 allowance after settlements and holds** | **0.44722184** |

The provider supplied usage for every resumed request. All 1,321 labels and 3,010 vectors completed. The 1,299 original reservations remain held at their original amounts, as separate attempts from the settled replacements. No financial or authorization error occurred during resumption.

### Evidence and resumption

In the OpenAI API dashboard, identify the project containing the API key named `research` and record the project ID and API-key ID from its key settings. Use the organization's Usage and Spend views for December 2026 in UTC to check month-to-date usage. For the incident, filter Usage to that project and key, GPT-6 Luna, Standard, and December 6 from 17:13 to 17:44 UTC if the filters are available. The still-held attempts were reserved from 17:17:12 to 17:39:25 UTC. Export request-level logs with timestamps, request IDs, HTTP status, provider error codes, response IDs and reported input and output tokens if available. If the dashboard only exposes aggregate usage or the logs omit failed or `store: false` requests, ask OpenAI Support to establish the disposition and token usage for each request in the local audit export. For attempts without an ID, provide UTC timestamps, model, endpoint and key ID. Retain the holds when Support cannot confirm the disposition. Share identifiers and receipts through the support channel without sending the key secret or request content. [OpenAI usage dashboard guide](https://help.openai.com/en/articles/10478918-reviewing-api-usage-and-costs) · [Usage API aggregation fields](https://developers.openai.com/api/reference/resources/admin/subresources/organization/subresources/usage/methods/completions)

The local `launch-reconciliation-2026-12-06.json` records the two verified adjustments and is already applied. The audit export below refreshes the unresolved list. For additional evidence, supply a local JSON array with `key`, `request_id` (null if absent), `outcome`, and `evidence` referencing the individual receipt or support finding. Use `not_processed` for a proven pre-inference rejection, `not_dispatched` for affirmative evidence of no dispatch, or `reported_usage` with `input_tokens` and `output_tokens` when usage is confirmed and the cached output is unavailable. Reconciliation appends the adjustment and leaves the original attempt intact. Replay after reconciliation keeps the exact payload and receives a new attempt identifier.

```sh
.venv/bin/python scripts/collection/paid_prepare.py inspect \
  --audit-output scripts/collection/.cache/launch-unresolved.jsonl
.venv/bin/python scripts/collection/paid_prepare.py reconcile --reconciliation-file /path/to/verified-evidence.json
.venv/bin/python scripts/collection/launch.py plan --ceiling-usd 2.91433389 --replace-unresolved
```

Run the paid stages in order when the plan fits and the owner has authorized continuation. Acknowledge any persisted provider pause with the operator confirmation. The replacement flag links one new attempt to each original unresolved attempt and keeps the original reserve in the cumulative balance. A linked replacement cannot receive another replacement. The retry stage keeps the approved structured label contract and raises the output ceiling after confirmed truncation on an original attempt. The embedding stage groups complete documents and stores each returned vector as Float32 under its exact model, dimension and canonical hash. Keep the approved M1 pilot, cached results and screened assets.

```sh
.venv/bin/python scripts/collection/paid_prepare.py resume \
  --evidence 'Verified research key access and December allowance in the owning project'
.venv/bin/python scripts/collection/launch.py translate --ceiling-usd 2.91433389 --replace-unresolved
.venv/bin/python scripts/collection/launch.py retry --ceiling-usd 2.91433389
.venv/bin/python scripts/collection/launch.py embed --ceiling-usd 2.91433389
.venv/bin/python scripts/collection/launch.py release
```

The `release` phase writes the fully indexed `launch.json` package for the existing transactional import, validation and activation. Keep `discovery.json` and its media for rollback. The current isolated preview and fully indexed primary release remain available throughout preparation.

For fresh local review only, the following commands can recreate a catalog preview from the retained receipts, files and settled labels. The existing preview is already prepared.

```sh
.venv/bin/python scripts/collection/launch.py screen
.venv/bin/python scripts/collection/launch.py media
.venv/bin/python scripts/collection/launch.py plan --ceiling-usd 2.91433389
.venv/bin/python scripts/collection/launch.py preview
```

Use the preview package only in a local review database with AI disabled.

### Capacity and hosted readiness

The preview uses **379,325,910 bytes** across 7,358 WebP files. The prior release uses **211,970,912 bytes** across 3,980 files, and every prior file is shared with the preview. The full screened photo set, including the prior release and approved alternate views, occupies **521,957,474 bytes** across 10,000 files. Variants retain the original proportions and include checksums, transformation metadata and asset-specific licenses. Unadmitted photos remain local for resumption.

The isolated PostgreSQL 17 database holding the prior release and preview uses **114,841,267 bytes**. Physical table sizes include TOAST. PostgreSQL shares source revisions, media assets and vectors by their existing keys. Both release memberships and their presentations remain available for rollback.

| PostgreSQL allocation | Bytes |
| --- | ---: |
| Stable records and source revisions, table storage | 22,396,928 |
| Localized presentations, table storage | 12,263,424 |
| Embeddings, table storage | 20,979,712 |
| All indexes on public relations | 30,982,144 |

A cold Chromium visit to Home, a 12-card gallery page, and one object with its related cards transferred **1.17 MB on desktop** and **2.65 MB on a high-density mobile viewport**. The script scrolled to load the relevant photographs, and the mobile browser selected larger responsive variants. Repeating the visit with the local browser cache transferred 7.5 KB and 8.7 KB respectively in revalidation traffic. If every visit were cold and hit the media origin, 5 GB would cover roughly 4,276 desktop or 1,889 mobile visits on those paths, or about 3,421 and 1,511 with 20% headroom. Actual origin usage depends on visitor paths and deployed cache behavior.

Neon lists 1 GB of PostgreSQL storage, 100 CU-hours, and 5 GB of monthly public transfer per Free project. A separate Free media project has 5 GB of object storage and its own 5 GB monthly transfer allowance. Anonymous reads require a `public_read` bucket, and the media service serves from the project region without a built-in CDN. Provider terms and the source-specific CC0 and CC BY-SA 4.0 obligations apply. M7 must verify Free access in an available region, upload a small set with the correct MIME and cache headers, confirm anonymous browser delivery and origin metering, and measure hosted database and media transfer before a full upload. [Neon pricing](https://neon.com/pricing) · [Transfer limits](https://neon.com/faqs/free-plan-limits-and-quotas) · [Public buckets](https://neon.com/docs/storage/buckets) · [Platform terms](https://neon.com/platform-terms) · [Collection rights](../research/collection-expansion/sources-and-licenses.json)

### Focused local validation

The existing importer validated the isolated preview's 4,166 entries, including stable identifiers, source revisions, rights, translations, image hashes and eligible vectors. The preview pointer was rolled back to the prior release and promoted again with the same activation command. Chromium checked desktop and mobile Home, filtered pagination, random discovery, sample new objects, photo enlargement, related images and all four editorial tours. An Italian astronomy page contained six new objects, and conventional search found the pictured SUMER qualification model by its stable ID. A cached Portuguese timekeeping question returned its grounded result on the preceding primary release and missed in the isolated preview. The app retained the approved interface and artwork. The production build and the focused offline preparation checks passed. The preview checks added no development spend. The primary development ledger held **US$0.023618975** pending the launch release checks.

The following service timings use local PostgreSQL, one warm-up and ten sequential measurements per operation, with no paid models. The preview vector measurements apply to the 2,477 indexed records. The launch-scale test still needs the missing whole-record vectors.

| Preview operation | p50 | p95 |
| --- | ---: | ---: |
| Homepage catalog data | 40 ms | 85 ms |
| Filtered gallery page and cards | 54 ms | 152 ms |
| Keyword search and cards | 388 ms | 431 ms |
| Exact cosine visual ranking | 29 ms | 36 ms |
| Exact cosine evidence ranking and passages | 36 ms | 54 ms |
| Exact cosine visual ranking with Computing and Deutsches Museum filters | 37 ms | 42 ms |

## Prepare and activate the collection

Run from the repository root with Node.js 24 LTS, PostgreSQL from Compose, and a Python environment with Pillow. The M0 fixture stays available to clean checkouts and CI. The sample uses the local research projections, curated records, and read-only SQLite cache already assembled for this project.

```sh
npm --prefix web ci
npm --prefix web run db:setup
npm --prefix web run db:start
npm --prefix web run db:migrate

python3 -m venv .venv
.venv/bin/python -m pip install -r scripts/collection/requirements.txt
.venv/bin/python scripts/collection/prepare_sample.py --fetch-media
npm --prefix web run collection -- import
npm --prefix web run collection -- validate
npm --prefix web run collection -- activate

.venv/bin/python scripts/collection/prepare_sample.py --development --fetch-media
npm --prefix web run collection -- import ../scripts/collection/.cache/development.json
npm --prefix web run collection -- activate ../scripts/collection/.cache/development.json
npm --prefix web run collection -- inspect

npm --prefix web run build
npm --prefix web run start
```

With `--fetch-media`, the preparation command fetches only the selected Deutsches Museum IIIF photographs missing from the collection's local cache. `--development` includes the eight reviewed illustrated additions and twelve complementary records and writes `development.json`. The unmodified 36-object sample still writes `candidate.json`. Omit the option for offline preparation. It uses cached full-size files when present and falls back to the verified research previews when those files have yet to be fetched. The Smithsonian images come from the approved prototype. Proportional WebP variants retain the frame and are served locally. The manifest includes source and review decisions, per-resource rights and credits, source revisions, variant dimensions, sizes and checksums, and exact vector eligibility. The original source fields and notes remain in the database with a shard and byte offset or a DOI and archive member. The original material and evaluation caches are consumed in place.

The package is written atomically to `scripts/collection/.cache/candidate.json`. Its SHA-256 determines the release ID. The package, image downloads, and generated `web/public/catalog-media/` files are ignored by Git. Keep the candidate package under a separate local filename when retaining a prior release. An interrupted preparation reuses completed downloads and existing matching derivatives. Import runs in one transaction. Repeating an unchanged import preserves the release and its stable record and media associations. An authorized update to a presentation or photograph creates a new candidate ID while stable record IDs continue to resolve.

Validation checks the candidate's persisted roles, IDs, revisions, field coverage, rights, image files and hashes, alternative text, verified external viewer evidence, and eligible vectors. Activation checks the same contract and updates the active release pointer transactionally. To return to a previous sample release, pass its retained candidate path to `npm --prefix web run collection -- activate <candidate.json>`. Keep the referenced files available. Revoked releases are ineligible for activation.

The visitor app reads the active release through an account with read-only catalog access. Explore uses shareable filter and pagination URLs. Conventional searches send the text in a POST body and keep it in memory during the search flow. The UI supports search across the localized title, summary and catalog terms, with exact matches ranked first. Random discovery uses the same filtered set and can pick from any page of the results. Complementary records retain their original language and are outside the illustrated gallery and object routes.

## Intelligent discovery release

Release `local-6151377d00ab5072` is active locally. It adds 434 original-language complementary records selected from the 700 evaluated sources. The selection favors records with substantial narrative passages absent from the existing package and skips 248 candidates with sparse or repeated narrative. It preserves all earlier entries and media.

| Institution | Illustrated | Complementary | Canonical vectors |
| --- | ---: | ---: | ---: |
| Smithsonian | 988 | 405 | 1,393 |
| Deutsches Museum | 986 | 47 | 1,033 |
| **Total** | **1,974** | **452** | **2,426** |

The 5,922 localized presentations and 3,980 WebP files carry forward unchanged. Every addition uses its frozen English or German source, with rights and provenance checked through the existing importer. The cached vector must match `text-embedding-3-large`, 1,536 dimensions, Float32 format, API origin, and the recomputed canonical SHA-256. No complementary record received a translation, new vector, or local photograph.

Starting with the retained `expanded.json` package and the existing evaluation caches, rebuild and activate the additive release from the repository root.

```sh
.venv/bin/python scripts/collection/add_evidence.py
npm --prefix web run collection -- import ../scripts/collection/.cache/discovery.json
npm --prefix web run collection -- activate ../scripts/collection/.cache/discovery.json
```

Activating the retained `expanded.json` package restores the earlier collection. Keep both packages and their existing media files for local rollback.

## Expanded local release

Release `local-0ef8906d5f56bce8` adds 1,930 illustrated records to the 44-object approved baseline. It preserves all 62 baseline records exactly, including their presentations, source revisions, cached vectors, and media associations.

| Institution | Illustrated | Complementary | Canonical vectors |
| --- | ---: | ---: | ---: |
| Smithsonian | 988 | 11 | 999 |
| Deutsches Museum | 986 | 7 | 993 |
| **Total** | **1,974** | **18** | **1,992** |

All 1,974 illustrated objects have English, Italian, and Brazilian Portuguese presentations, for a total of 5,922. Each new record reuses a whole-record vector whose model, dimension, Float32 format, and SHA-256 match the frozen research input. The seven vectors generated earlier for the 44-object release remain in use. The expansion incurred zero new embedding charges.

The 3,980 local WebP variants occupy **211,970,912 bytes**, approximately **212 MB**. This includes 1,974 cover photos and 16 previously approved alternate views, each with a large and compact variant. The screened source derivatives occupy about 174 MiB in the working cache. Screening excluded 32 candidates for duplicate photo assignments, unsuitable dimensions, or museum delivery errors. All admitted records have a decoded image and per-resource license evidence. The two verified Smithsonian 3D views remain available.

The approximately 2,000-object target is fulfilled locally. Generated labels favor documented specimen identity, materials, and scoped dates. Visitors can follow the link to the original source for fuller context. Hosted image storage remains deferred.

## Development release coverage

The approved baseline release, `local-f7fbf3a2c5946bd1`, retains all 44 illustrated objects and all 18 complementary records from `local-79b989f25d06e4d8`. It adds seven canonical source vectors and preserves every record revision, presentation, and media association. The indexed package is retained locally as `development-indexed.json`. The unindexed development package and the original 36-object sample remain available for rollback.

| Institution | Illustrated | Complementary | Illustrated vectors | Complementary vectors |
| --- | ---: | ---: | ---: | ---: |
| Smithsonian | 26 | 11 | 26 | 11 |
| Deutsches Museum | 18 | 7 | 18 | 7 |
| **Total** | **44** | **18** | **44** | **18** |

All 44 illustrated objects have English, Italian, and Brazilian Portuguese presentations. The release contains 44 covers, 16 alternate views, 180 localized photo descriptions, 120 WebP derivatives totaling 8.98 MB, and the same two verified external 3D links. The A. Lange & Söhne marine chronometer uses the verified research preview because the IIIF service rejected the larger size. Its supplied photo credit, license and derivative URL are retained.

The release reuses 55 exact cached vectors. Seven new vectors cover the four Smithsonian sample gaps, the Deprez–d’Arsonval galvanometer (`dm:615761`), the Carl Zeiss Ultraphot camera microscope (`dm:699168`), and the sextant gear-cutting machine (`dm:713843`). Each paid embedding matched the canonical UTF-8 SHA-256, used `text-embedding-3-large` at 1,536 dimensions, and was stored as Float32. PostgreSQL verified all 62 vectors and the media checksums before activation.

## Approved sample coverage

| Primary theme | Smithsonian illustrated | Deutsches Museum illustrated | Complementary, both |
| --- | ---: | ---: | ---: |
| Astronomy and space exploration | 4 | 1 | 2 |
| Physics and scientific instruments | 2 | 1 | 0 |
| Medicine and biology | 3 | 1 | 0 |
| Communication | 4 | 2 | 2 |
| Computing and mathematics | 3 | 1 | 0 |
| Transport and aviation | 4 | 1 | 0 |
| Navigation and timekeeping | 3 | 1 | 0 |
| Energy and industry | 3 | 2 | 2 |
| **Total** | **26** | **10** | **6** |

The Smithsonian contribution comprises 18 NMAH and eight NASM illustrated objects. Each institution contributes three complementary records. The sample spans the 18th through 21st centuries, with original objects, physical models, patent models, prototypes, replicas, and records of undetermined nature. Multiple verified thematic tags can apply to one object.

The 36 objects have 108 presentations and 156 localized photo descriptions in English, Italian, and Brazilian Portuguese. There are 36 cover photos, 16 alternate views, 104 WebP derivatives, and two Smithsonian Voyager links with independent CC0 resource evidence. Smithsonian presentations reuse the approved prototype with reviewed date and nature fields. The ten German presentations draw on the LIDO source evidence and the curated inventory views. German text adaptations and photographs carry the source’s CC BY-SA 4.0 license with credits and the source edition where applicable.

The cache supplied 32 of 36 whole-record illustrated vectors and all six complementary vectors. The four illustrated gaps are the Apollo lunar stereo camera (`nasm_A19750019000`), Winlock & Huddleston psychrometer (`nmah_1167496`), Thomas arithmometer (`nmah_690692`), and Odhner arithmometer (`nmah_690752`). They remain available through catalog search and browsing.

## Approximately 2,000 illustrated objects

The frozen research has 34,904 preliminarily eligible illustrated candidates, with 29,327 Deutsches Museum and 2,513 Smithsonian candidates after exploratory diversity limits. Within that pool, the frozen evaluation already has 2,000 illustrated candidates, 1,000 per institution. All 2,000 have matching model, dimension, Float32 byte length, API origin, and canonical SHA-256 in the local cache. Each candidate still needs its photo, rights, identity, presentation, and suitability checked before activation. [Collection supply](../research/collection-expansion/REPORT.md#expansion-scenarios) · [Evaluation corpus](../research/retrieval-evaluation/REPORT.md)

Use the frozen split as a cost baseline. Retaining all 44 approved development objects within 2,000 keeps 37 overlapping records and replaces seven frozen slots with the other local objects. That leaves approximately 1,956 records to prepare, comprising 974 Smithsonian and 982 Deutsches Museum objects. The 132 local presentations are ready to carry forward when their evidence stays unchanged. Allow for 5,868 remaining localized presentations, with original English titles or fields reused when suitable. All seven existing gaps have been filled with 2,553 reported embedding tokens. Under this selection assumption, all 2,000 vectors would be available from the research cache and completed preparation ledger, subject to unchanged canonical hashes. The full frozen illustrated corpus totals 716,830 embedding tokens if all vectors ever need regeneration.

| Estimate | Basis | Approximate cost |
| --- | --- | ---: |
| Translation input | 694,000 source tokens plus 250 per record for instructions, output schema and photo observations, about **1.18M input tokens** | US$0.12 Standard |
| Translation output | **0.50–0.67M tokens**, based on the sample's localized title, short summary, date and alt text plus structured field references and headroom | US$0.25–0.34 Standard |
| Existing gaps, settled | **2,553 input tokens**, seven new vectors | US$0.00033189 Standard |
| Standard translation forecast before the pilot | Luna Standard translation for the planned expansion | **US$0.37–0.46** |

The token counts use the frozen tokenizer as a planning proxy. Official rates checked December 5, 2026 are US$0.10 input and US$0.50 output per million short-context tokens for GPT-6 Luna Standard, with half those rates for Batch. The Standard embedding rate is US$0.13 per million tokens for `text-embedding-3-large`. If 10% of records require replacements with uncached text at the frozen mean length, plan for roughly 72,000 additional embedding input tokens, or about US$0.01 Standard. Estimates exclude editorial labor, photo storage and transfer, regional pricing uplifts, and any tax. [GPT-6 Luna pricing](https://developers.openai.com/api/docs/models/gpt-6-luna) · [Embedding pricing](https://developers.openai.com/api/docs/models/text-embedding-3-large)

The 44 development covers use 6.97 MB across two variants per photo. The full development release, including 16 alternate views, uses 8.98 MB. At the observed mean, 2,000 covers project to **317 MB** in local WebP derivatives, or **408 MB** at the development release's rate of alternate photography. Allow roughly **0.5–0.65 GB** for public-ready variants depending on the selected images. Source downloads and archived release copies require separate working storage. Vector payloads for 2,000 records occupy about 12.3 MB before PostgreSQL overhead.

At scale, verify the photo is the correct specimen and view, remove unsuitable duplicates, preserve qualified dates and object nature, and retain asset-specific credits and licenses. Include ShareAlike and attribution review of the German adaptations, any relevant database rights and media service conditions, and independent approval where third-party material appears. Sparse records can use concise presentations based on verified metadata. Complementary evidence remains outside the translation estimate. [Rights inventory](../research/collection-expansion/sources-and-licenses.json)

## Authorized translation pilot

The owner authorized **US$0.60 total** with a **US$0.02 pilot sublimit**. The pilot used Standard GPT-6 Luna with reasoning disabled and no tools. The estimate before dispatch was US$0.008342 in conservative reservations for eight payloads. One initial response for the Morse–Vail key failed output validation and was settled before one corrected attempt. The corrected schema binds the record ID, attribution, and permissible source references to the input values.

Eight final responses passed structural checks. Each was reviewed in English, Italian, and Brazilian Portuguese against the original source fields, date roles, and approved photo observations.

| Object | Review outcome |
| --- | --- |
| Hubble scale model | Preserved scale, module identity, contractor, and the 1983 donation date. The approved Portuguese wording for the solar panels remains more idiomatic. |
| Morse–Vail telegraph key | The corrected response preserved Alfred Vail's role and the museum's uncertainty about the first line. |
| Wright Flyer | Preserved the original aircraft, Kitty Hawk, and the December 1903 flight. |
| Bond marine chronometer | Preserved the approximate date and identified the priority claim as tradition. |
| IBM scanning tunneling microscope replica | Preserved replica status, the date of the original design, and the scanning tunneling terminology. |
| First implantable pacemaker replica | **Material error across all three locales.** The response assigned Siemens-Elema's production credit from the replica record to the original 1958 device. The narrative credits development and prototyping to Rune Elmqvist and Åke Senning. |
| Zuse Z 22 | Preserved the magnetic drum and ferrite-core memory from sparse metadata. |
| KUKA industrial robot | Preserved the identity and 1998 catalog date from sparse metadata. |

The pilot failed the factual quality gate. The approved manual labels remain published, and bulk translation stopped at that gate. A corrected pilot should supply scoped evidence that distinguishes the exhibited specimen, its maker, the historical original, and the role of each date. The seven independent embeddings for the already approved collection were completed.

| API operation | Reported input tokens | Reported output tokens | Calculated cost |
| --- | ---: | ---: | ---: |
| Translation pilot, including the settled rejected response | 11,831 | 3,391 | US$0.00287860 |
| Seven missing embeddings | 2,553 | 0 | US$0.00033189 |
| **Total** | **14,384** | **3,391** | **US$0.00321049** |

All requests were settled from provider-reported usage at Standard list rates. There are zero pending reservations. [Translation pricing](https://developers.openai.com/api/docs/models/gpt-6-luna) · [Embedding pricing](https://developers.openai.com/api/docs/models/text-embedding-3-large)

## Corrected pilot and expansion

The previous pacemaker request was reconstructed and its SHA-256 verified against the ledger. It contained a single header with the replica's type, Siemens-Elema's production line, and `Production / 1958`. The same evidence bundle contained the narrative about the original device and displayed 1958 as the first implantation. The request marked the object as a replica and supplied an unassigned date role. The prompt's general separation instruction left individual fields unbound to an entity. The model joined the manufacturer line to the original device. Ambiguous source scoping was the primary cause.

The corrected request gives each claim a named entity and role. Pilot facts distinguish the photographed specimen from a historical referent. Scope-ambiguous claims are omitted from the label input. For the pacemaker, the corrected source names the replica and separates the original's developers and first implantation. The canonical source and its embedding hash were left unchanged.

All eight corrected GPT-6 Luna responses passed factual review in English, Italian, and Brazilian Portuguese. The pacemaker and IBM microscope retained replica status, and historical details referred explicitly to the originals. The Hubble model retained the model-specific fabricator and donation date. The Morse–Vail key and Bond chronometer retained their uncertainty. The Wright Flyer retained its documented original flight and developers. Zuse and KUKA labels stayed within their sparse evidence. The corrected round cost **US$0.00203100**, bringing cumulative pilot spending to **US$0.00490960** against the **US$0.02** pilot limit.

Expansion uses a conservative scope for catalog titles, recorded materials, and unambiguous specimen manufacture dates. The original source documents and contextual sections remain attached to their revisions. Stable date templates retain exact, approximate, before, after, and decade qualifiers where supported. The first 24 expansion responses were checked across all 16 institution–theme pairs and additional model, replica, patent model, and prototype examples. Interim and final reviews checked more translated records, including replicas with named referents and qualified dates. The Campani microscope label now describes a replica of Campani's microscope. The Ertel label retains the company's name, and the BMW 328 label assigns the streamlined body to Wendler. The Kranaosphinctes label attaches the fossil age to the represented specimen. These four targeted editorial amendments carry their source references.

| API operation | Reported input tokens | Reported output tokens | Calculated cost |
| --- | ---: | ---: | ---: |
| Original pilot, including the settled rejected response | 11,831 | 3,391 | US$0.00287860 |
| Corrected pilot | 5,970 | 2,868 | US$0.00203100 |
| Earlier seven missing embeddings | 2,553 | 0 | US$0.00033189 |
| 1,930 expansion labels | 1,302,889 | 557,607 | US$0.40909240 |
| **Cumulative total** | **1,323,243** | **563,866** | **US$0.41433389** |

All requests settled under the **US$0.60** ceiling. The ledger contains zero pending reservations and retains the original pilot charges. Calculations use provider-reported usage at Standard list rates. [GPT-6 Luna pricing](https://developers.openai.com/api/docs/models/gpt-6-luna) · [Embedding pricing](https://developers.openai.com/api/docs/models/text-embedding-3-large)

### Offline ledger and guarded commands

From the repository root, `plan` and `inspect` run without an API credential. Reuse the ignored `preparation-ledger.sqlite` across restarts. It tracks exact request payload hashes, reservations, settled input and output tokens, calculated charges, and provider IDs. Completed responses replay from the ledger. Requests with uncertain outcomes retain their reservations until reconciled against provider records. Rejected outputs retain settled usage. The command does not automatically retry either case. The ledger applies the **US$0.60** overall ceiling and the **US$0.02** cumulative translation pilot sublimit independently, including earlier requests.

```sh
python3 scripts/collection/paid_prepare.py plan --candidate scripts/collection/.cache/development-indexed.json
python3 scripts/collection/paid_prepare.py inspect
python3 -m unittest discover -s scripts/collection -p test_paid_prepare.py
```

With a valid offline credential and explicit spending authorization, `paid_prepare.py pilot --ceiling-usd 0.60 --candidate scripts/collection/.cache/development-indexed.json` produces the corrected, scoped request set. Record human review in the ignored `pilot-review.json` keyed by exact request hash. Translation expansion requires `"accepted"` for all eight entries in the current request set. The embedding operation can fill gaps for already approved canonical records independently of the presentation review.

The release can be rebuilt from the read-only research data and the local preparation caches. Screening records exclusions, photo download and derivative stages reuse their local receipts, and translation replays completed approved-scope requests by hash. Keep the candidate package, local images, and ledger when retaining a release for rollback.

```sh
.venv/bin/python scripts/collection/expand.py screen
.venv/bin/python scripts/collection/expand.py facts
.venv/bin/python scripts/collection/expand.py media
.venv/bin/python scripts/collection/paid_prepare.py translate --ceiling-usd 0.60 \
  --candidate scripts/collection/.cache/development-indexed.json \
  --facts scripts/collection/.cache/expansion/facts.json --workers 16
.venv/bin/python scripts/collection/expand.py release
npm --prefix web run collection -- import ../scripts/collection/.cache/expanded.json
npm --prefix web run collection -- activate ../scripts/collection/.cache/expanded.json
```

Restart the local production server after generating the new photo files so it recognizes them. The previous vetted `development-indexed.json` remains usable with the same activation command. Keep the offline API credential separate from the public application's budget and provider access.
