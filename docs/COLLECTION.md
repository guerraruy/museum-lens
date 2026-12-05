# Local collection and expansion estimate

## Prepare and activate the sample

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
npm --prefix web run collection -- inspect

npm --prefix web run build
npm --prefix web run start
```

With `--fetch-media`, the preparation command fetches only the ten selected Deutsches Museum IIIF photographs missing from the collection's local cache. Omit the option for offline preparation. It uses cached full-size files when present and falls back to the verified research previews when those files have yet to be fetched. The Smithsonian images come from the approved prototype. Proportional WebP variants retain the frame and are served locally. The manifest includes source and review decisions, per-resource rights and credits, source revisions, variant dimensions, sizes and checksums, and exact vector eligibility. The original source fields and notes remain in the database with a shard and byte offset or a DOI and archive member. The original material and evaluation caches are consumed in place.

The package is written atomically to `scripts/collection/.cache/candidate.json`. Its SHA-256 determines the release ID. The package, image downloads, and generated `web/public/catalog-media/` files are ignored by Git. Keep the candidate package under a separate local filename when retaining a prior release. An interrupted preparation reuses completed downloads and existing matching derivatives. Import runs in one transaction. Repeating an unchanged import preserves the release and its stable record and media associations. An authorized update to a presentation or photograph creates a new candidate ID while stable record IDs continue to resolve.

Validation checks the candidate's persisted roles, IDs, revisions, field coverage, rights, image files and hashes, alternative text, verified external viewer evidence, and eligible vectors. Activation checks the same contract and updates the active release pointer transactionally. To return to a previous sample release, pass its retained candidate path to `npm --prefix web run collection -- activate <candidate.json>`. Keep the referenced files available. Revoked releases are ineligible for activation.

The visitor app reads the active release with its read-only PostgreSQL account. Explore uses shareable filter and pagination URLs. Conventional searches send the text in a POST body and keep it in memory during the search flow. The UI supports search across the localized title, summary and catalog terms, with exact matches ranked first. Complementary records retain their original language and are outside the illustrated gallery and object routes.

## Local release coverage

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

Use the frozen split as a cost baseline. Retaining the 36-object sample within 2,000 keeps 32 overlapping records and replaces four frozen Smithsonian slots with the remaining sample objects. That leaves approximately 1,964 records to prepare, comprising 974 Smithsonian and 990 Deutsches Museum objects. The 108 sample presentations are ready to carry forward when their evidence stays unchanged. Allow for 5,892 remaining localized presentations, with original English titles or fields reused when suitable. Budget for 1,996 reusable illustrated vectors and four gaps if the retained hashes stay unchanged. Allow for 2,371 embedding tokens for those gaps. The full frozen illustrated corpus totals 716,830 embedding tokens if all vectors ever need regeneration.

| Estimate | Basis | Approximate cost |
| --- | --- | ---: |
| Translation input | 697,000 source tokens plus 250 per record for instructions, output schema and photo observations, about **1.19M input tokens** | US$0.12 Standard |
| Translation output | **0.50–0.67M tokens**, based on the sample's localized title, short summary, date and alt text plus structured field references and headroom | US$0.25–0.34 Standard |
| Embedding gaps | **2,371 input tokens**, one vector for each unmatched canonical record | US$0.00031 Standard |
| Expected API total | Luna Standard translation, plus the embedding gaps | **US$0.37–0.46** |
| Expected API total with Batch translation | Luna Batch translation, plus Standard embedding of the gaps | **US$0.18–0.23** |

The token counts use the frozen tokenizer as a planning proxy. Official rates checked December 5, 2026 are US$0.10 input and US$0.50 output per million short-context tokens for GPT-6 Luna Standard, with half those rates for Batch. The Standard embedding rate is US$0.13 per million tokens for `text-embedding-3-large`. A 25% translation contingency brings Batch to approximately US$0.23–0.29, before any substitution work. If 10% of records require replacements with uncached text at the frozen mean length, plan for roughly 72,000 additional embedding input tokens, or about US$0.01 Standard. Estimates exclude editorial labor, photo storage and transfer, regional pricing uplifts, and any tax. [GPT-6 Luna pricing](https://developers.openai.com/api/docs/models/gpt-6-luna) · [Embedding pricing](https://developers.openai.com/api/docs/models/text-embedding-3-large)

The 36 sample covers use 5.58 MB across two variants per photo. The full sample including 16 alternate views uses 7.60 MB. At the observed mean, 2,000 covers project to **310 MB** in local WebP derivatives, or **422 MB** at the sample's rate of alternate photography. Allow roughly **0.5–0.65 GB** for public-ready variants depending on the selected images. Source downloads and archived release copies require separate working storage. Vector payloads for 2,000 records occupy about 12.3 MB before PostgreSQL overhead.

At scale, verify the photo is the correct specimen and view, remove unsuitable duplicates, preserve qualified dates and object nature, and retain asset-specific credits and licenses. Include ShareAlike and attribution review of the German adaptations, any relevant database rights and media service conditions, and independent approval where third-party material appears. Sparse records can use concise presentations based on verified metadata. Complementary evidence remains outside the translation estimate. [Rights inventory](../research/collection-expansion/sources-and-licenses.json)

## Paid translation pilot for owner approval

Use eight already reviewed objects, one per theme and four per source language. Use Hubble, Morse–Vail, Wright Flyer, and the Bond chronometer from the Smithsonian. Use the IBM scanning tunneling microscope replica, pacemaker replica, Zuse Z 22, and KUKA robot from the Deutsches Museum. These exercise long and sparse records, technical terms, qualified events, names and identifiers, and CC0 and CC BY-SA attribution.

Reserve up to **US$0.02** in the separate offline preparation project for one Standard GPT-6 Luna request per object, with reasoning disabled and no tools. The working maximum is 12,000 input and 4,000 output tokens overall, or about US$0.0032 at the published rates. Give the model real source fields and vetted descriptions of visible photographic details. The English instructions should request visitor copy specifically in English, Italian, and Brazilian Portuguese, preserve uncertainty and catalog roles, and require a source field for supported claims. Use the candidate's presentation fields and keep the photographic alt text tied to the selected asset. Record request IDs, model, input hash, prompt and schema versions, reserved amount, and reported usage in the offline ledger. Reconcile uncertain attempts before any retry.

Compare all outputs against the original evidence and manual reference presentations. Stop for a material error in specimen identity, nature, dates, source attribution or visible details, or exhausted pilot allowance. Use measured output and human review from the pilot to authorize any Batch submission. The pilot requires explicit owner authorization.
