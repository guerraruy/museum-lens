# Local collection and expansion estimate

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
