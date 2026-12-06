# MuseumLens AI — Implementation roadmap

**Stage 5 · December 5, 2026 · Plan approved by the owner**

The prototype and research use commit `0b644843bd84275597e4cafc6fc2b5774b5a0681` as their reference. Stage 5 approval concludes planning. The foundation and subsequent visitor workflows can be tried locally, with AI disabled by default. [Product](PRODUCT.md) · [Architecture](ARCHITECTURE.md)

## Development guidelines

- **Coherent delivery.** Group related tasks into complete, usable workflows. Work independently within the authorized scope and involve the owner only for consequential decisions, external or financial authorization, or genuine blockers. Avoid subdivisions, checkpoints, and interim approvals that add no delivery value.
- **Focused tests.** Verify essential behavior and scale coverage to the change and its risk. Preserve security, data integrity, and financial control checks. Skip artificial coverage or quantity targets and full-suite reruns after small changes.
- **Implementation and verification together.** Implement and verify the change in the same session whenever possible. Close the milestone when its acceptance criteria are met. Handle secondary issues as part of the work when they affect delivery, avoiding repetitive review phases.
- **Simplicity with concrete benefits.** Choose the simplest solution that meets the requirements. Justify any technology, abstraction, service, precaution, or increase in scope and effort by the benefit to the visit, quality, security, cost, or maintenance.
- **Early access to visitor workflows.** Use a small sample of real data to make the interface available while curation progresses. Prioritize increments that are visually usable end to end. Give the owner a workflow to try at the end of relevant milestones and limit time spent on infrastructure that has no visible effect on the application.

These guidelines also apply to one-off repository tasks. [Repository instructions](../AGENTS.md)

## Sequence, dependencies, and effort

| Milestone | What can be tried | Primary dependency | Approximate effort |
| --- | --- | --- | --- |
| M0 · Foundation | Local application foundation with navigation in three languages, two themes, and PostgreSQL migrations | Stage 5 approved and start authorized | 3–4 person-days |
| M1 · Collection Pipeline | Imported pilot collection with images, rights, localization, and reused vectors where eligible | M0 for the data contract and import | 8–12 person-days |
| M2 · Digital Museum | Full catalog and object-detail visit, including filters and random discovery | M0 and a usable M1 sample | 7–10 person-days |
| M3 · Intelligent Discovery | Discovery in EN, IT, and PT-BR with evidence, citations, and a technical panel | Minimum M2 screens, M1 vectors, and early M5 cost control | 6–9 person-days |
| M4 · Exhibitions | Editorial tours and a custom creation pilot, including conversion from a discovery | M2 for editorial tours, M3 and early M5 controls for generation | 6–9 person-days |
| M5 · Public AI Access | Cache, limits, and graceful degradation demonstrated in the validation environment | Part brought forward after M0, then consolidated with M3 and M4 | 4–6 person-days |
| M6 · Collection Expansion | Release candidate subject to curation and quotas | M1, M2, and feedback from M3/M4, with the final version after M5 | 7–12 person-days |
| M7 · Deployment | Public site on the domain with verifiable operation | M5, M6, and infrastructure authorization | 3–5 person-days |
| **Total** | **One person, approximate net effort** | | **44–67 person-days** |

The person-day ranges estimate implementation, focused review, and expected adjustments. The calendar adapts to dependencies, batch results, and access and service availability. The M1 sample unblocks M2 before the 2,000-object batch. Minimum M5 controls can progress alongside the catalog. Count time spent on the online Budget Guard under M5, even if the work happens before M3. Deliver the offline preparation ledger in M1 before any paid pilot for translation or vector generation.

## M0 — Foundation

**Status.** Complete and fully approved by the owner, including visual acceptance of the home page with the Hubble photograph in the light and dark themes. [Running locally](../README.md)

**Goal and dependencies.** Initialize the local monolith once M0 is authorized to start, using the approved baseline's interface and research as references.

**Deliverables and tasks.** Application in `web/`, modules, development scripts, and documented variable names without actual values. App Router, strict TypeScript, stable versions pinned in a lockfile, `en`, `it`, and `pt-br` routes, a flag selector, two themes, and visual design tokens. Set up local PostgreSQL with pgvector, reproducible migrations, and a small fixture. Add an initial workflow for deterministic installation, linting, type checking, building, and applying migrations in a disposable database. Test the foundation with a mocked or disabled AI client.

**Acceptance.** In a clean environment, a person can start the application, use the base navigation in three languages, switch themes and reload, run and safely reapply migrations, and load the fixture. The locally reproducible CI checks pass. Next.js uses `web/` as its root and ignores the offline credential at the repository root. Preserve the history and contents of `prototype/` and `research/`.

**Results.** A clean install, type checking, linting, and building passed with Node.js 24. Chromium confirmed navigation in three languages, persistence of language and theme, and the desktop and mobile layouts, including reduced motion and no overflow at 320 px. In a disposable PostgreSQL 17.11 database with pgvector 0.8.7, the first run applied two migrations and the second applied zero. The CC0 Hubble fixture loaded twice and was queryable through the read-only account with all three presentations and both photo variants. Next.js ignored the test variable placed at the repository root. The public bundle and history checks found no credentials. The prototype and research were preserved.

**Implementation decisions.** Strict TypeScript 6.0.3 falls within the lint tooling's supported range. The navigation serves a static Hubble sample. Explore is provisional and will be replaced by the full gallery in M2. The migrations establish the versioned catalog, media, and vector storage. The exhibition schema and the cache and usage contracts arrive with their respective modules.

**Authorizations.** M0 starts at the owner's request. It can be completed using public dependencies and local PostgreSQL. Neon access, GitHub linking, remote repository creation, publication, DNS, and API spending are handled at their corresponding milestones. Use local tools already available and request system access when a necessary installation requires it.

## M1 — Collection Pipeline

**Status.** Complete for local development. The M1 release has 1,974 illustrated objects, 18 complementary records, 5,922 localized presentations, and 1,992 verified vectors. All 44 approved baseline objects and the baseline release are retained. The corrected eight-object translation pilot passed in three languages after introducing specimen- and referent-scoped evidence. The expanded release was screened, translated under the cumulative offline cap, and activated transactionally after validation. Hosted storage validation is deferred. [Local commands, pilot review, and expenditure](COLLECTION.md)

**Goal and dependencies.** Turn local materials into importable releases and publish an initial representative sample locally. The import uses the M0 data contract. Reading and projecting the inputs can begin once that contract is defined.

**Deliverables and tasks.** Select approximately 24–40 objects across the eight subjects, institutions, eras, object natures, and levels of evidence, plus a small supplementary set. Reuse authorized photos, presentations, and examples already available in the prototype when they cover the selection. Manually complete the pilot's minimum localized fields where necessary, retaining attribution. Implement incremental import, screening, per-asset rights verification, responsive photos, translation, vector reuse, and staging import. Trial delivery with local photos and, when authorized, with a small free Neon bucket. Pilot translation in all three languages before scaling under the authorized offline budget to approximately 2,000 approved illustrated objects.

**Acceptance.** The sample with verified photos, distinct object natures, supplementary sources, and localized text is inspectable in the database and usable on the screens as they become available. Rerunning a batch with the same inputs preserves IDs and results, resumes after interruption, and demonstrates reuse of eligible hashes. The manifest records what was accepted or rejected and why. References, media, and credits match the originals. Exercise actual photo delivery with an anonymous browser. The development expansion counts only records that pass quality checks. Before large-scale translation, the pilot demonstrates that facts, missing information, terminology, names, IDs, and licenses are preserved across the three presentations.

**Authorizations.** Access to the Neon account for practical validation of the separate free database and media projects when used. For paid offline API use, obtain a spending cap for the pilot and for subsequent batches, which depend on pilot results. Present the model, volume, estimated tokens, reusable vectors, margin, and stopping criteria. Confirm availability and applicable terms for the sources and assets in use. Record reservations before submission and reconcile usage before retrying attempts with uncertain charges.

## M2 — Digital Museum

**Status.** The local M2 visitor workflow satisfies the catalog acceptance criteria. The approved Hubble homepage leads into highlights, eight themes, and a paginated gallery. Conventional search and random discovery use the active filters. Localized object pages include photo enlargement, related records, credits, and verified external 3D links. About, Architecture, Privacy, and Sources, Credits, and Licensing are available in all three languages. The two owner-requested usability corrections passed desktop and mobile checks in both themes. Exhibition tours are tracked under M4. [Try the local museum](../README.md#running-locally)

**Goal and dependencies.** Deliver a complete museum visit using the M0 foundation and the initial M1 sample. Collection expansion continues while the screens are built.

**Deliverables and tasks.** Home with a photographic feature, actionable suggestions, subject areas, highlights of available exhibitions, and random discovery. Gallery, conventional search, exact matches, facets, and thematic browsing. Object details with photo enlargement, additional views, available context, object nature, related records, sources, licenses, and verifiable external 3D. Implement institutional navigation and text that can already be verified. Full exhibition creation and tours, including the editorial catalog, arrive in M4. The results view accommodates explanations and citations once M3 is enabled.

**Acceptance.** The owner can move from Home through the gallery, filters, object details, photo enlargement, and the original source, including an identified replica or model, a brief record, and an approved external 3D resource. The owner can switch languages while keeping the same record, use a keyboard in the main workflow, and select a random object within the active filters. Compare desktop, mobile, dark, light, and reduced-motion behavior with the approved screenshots. Conventional search and filters remain useful with AI turned off. [Visual reference](../prototype/screenshots/)

**Authorizations.** Catalog and photo access were already verified in M1. This milestone has no planned AI expenditure.

## M3 — Intelligent Discovery

**Status.** Complete and fully approved for local development. The owner accepted intelligent discovery, grounded explanations, citations, gallery behavior, and the optional execution panel in both themes. Explore has synchronized upper and lower pagination that returns visitors to the gallery. [Final approval and owner findings](DISCOVERY.md#final-m3-approval)

**Goal and dependencies.** Make semantic discovery deliver visible value to the catalog. It uses the essential M2 screens, M1 records and vectors, and the M5 Budget Guard brought forward before the first paid online test.

**Deliverables and tasks.** Integrate `OpenAIEmbeddings`, exact cosine search, both retrieval purposes using one vector per query, shared context, `ChatOpenAI`, and schema and identifier validation. Route suggested questions through the same flow as free-form questions. Implement references, refinements, insufficient evidence and out-of-scope states, a minimal validated cache, and a collapsed technical panel. Verify the integration first with fixtures and mocked responses. Run the Luna pilot only under an authorized spending cap.

**Acceptance.** In all three languages, demonstrate an exact match without a paid call, a natural-language query that retrieves illustrated objects, an answer grounded in EN/DE originals, and ambiguous, out-of-scope, and insufficient-evidence cases, with verifiable objects and citations. Show that supplementary sources can ground answers while remaining outside gallery results. Independent review by claim, specimen, and passage accepts zero material errors in grounding, identity, object nature, or citation. The technical panel demonstrates the steps, the source of the result, and available metrics, including cache status. Record initial warm and cold SQL p50/p95 latencies separately from the earlier local evaluation.

**Authorizations.** Local M3 requests use the US$0.10 cumulative development cap and a dedicated credential. At final approval the ledger had settled US$0.011299620, with US$0.088700380 remaining. The development ledger is separate from offline preparation and the public operating budget.

## M4 — Exhibitions

**Status.** Complete and owner-approved. The local catalog has four editorial tours with localized narratives, photographs, sources, and scroll-based progress. Visitors can create a temporary exhibition from a topic, suggestion, or discovery. Final approval covers the five-panel perspective artwork, the shared stage connections, and the corrected four-stop astronomy exhibition. [M4 implementation and pilot](EXHIBITIONS.md)

**Goal and dependencies.** Deliver editorial and custom exhibitions using the same tour format. Start editorial tours on the M2 foundation and incorporate generation after M3.

**Deliverables and tasks.** A thematic editorial catalog, an initial collection based on the approved references and reviewed in three languages, and tours with steps, progress, navigation, and photographs. Implement generation from a topic and conversion of queries with their filters. Reuse retrieval, passage selection, validation, instrumentation, and caching for narrative and connections. Use short tours only when the connection can be explained with evidence. When evidence is scarce, offer a path to the catalog.

**Acceptance.** The owner can visit an editorial exhibition with AI disabled, navigate steps by mouse or keyboard on desktop and mobile, and see progress under reduced motion. In the pilot, the owner starts with a free-form topic or discovery and receives distinct objects, valid references, and a narrative covering four to eight objects when the evidence supports it. A short case remains coherent without padding. A case with inadequate evidence offers visual results or a way to reframe the topic. References support the transitions and facts about the correct specimen. Visual review covers the cover, tour, progress, and creation page.

**Authorizations.** Editorial review of tours and attributions before publication. The owner extended the existing cumulative US$0.10 local development authorization to the M4 pilot. Discovery and exhibition calls use the same ledger. Public operating limits remain in M5.

## M5 — Public AI Access

**Status.** Technically complete for local development. The public accounting scope, anonymous visitor controls, PostgreSQL cache reuse, owner commands, and localized fallbacks are implemented. The production database row and deployment switch default to disabled. [Controls, commands, and configuration](DISCOVERY.md#public-ai-access-and-owner-controls)

**Delivery.** Migration `006_public_ai_access` preserves prior attempts in the cumulative development scope. Configurable public defaults are US$0.50 per UTC day and US$5.00 per UTC month, with a one-time monthly warning at 80%. A signed anonymous visitor receives 10 discovery and three personalized exhibition operations per UTC day when paid work is needed. A valid cache hit makes no dispatch and uses no individual allowance. Rate protection still applies. The catalog and editorial visits work independently of the AI spending controls.

**Validation.** Six M5 integration cases and four targeted discovery and exhibition regressions passed using disposable PostgreSQL data and simulated providers. They covered concurrent admission, quota separation, cache reuse, deduplication, unknown charges, abandoned leases, UTC rollover, monthly warning, shutdown, signed cookies, untrusted headers, origin and oversized body rejection, and continued conventional search. The build, lint, type check, migration reapplication, and runtime database smoke check passed. Chromium verified shutdown and privacy in all three languages, conventional search and random navigation, editor-curated visits, and a valid cached personalized visit. The development ledger held US$0.023618975 in 115 settled attempts and no outstanding amount. M5 made no billable provider calls.

**Production dependencies.** M7 requires owner authorization, a production database and dedicated OpenAI project, actual provider pricing and limits verification, deployment and header verification, warning delivery, and an authorized production smoke test. Production activation and infrastructure remain outside M5.

## M6 — Collection Expansion

**Status.** Complete locally. The primary museum runs `local-8656081ace4d740b` with 4,984 illustrated objects, 503 complementary records, three presentations per illustrated object, and 5,487 compatible vectors. The previous fully indexed release is retained for rollback and the isolated catalog preview remains available. Focused catalog, editorial, semantic discovery and personalized exhibition checks passed. The offline ledger retains the original unresolved reservations alongside the individually settled replacements. Hosted publication and public AI activation remain M7 work. [M6 local release and validation](COLLECTION.md#m6-local-launch-release) · [Offline accounting](COLLECTION.md#spending-and-recovery)

**Goal and dependencies.** Prepare a release candidate with approximately 5,000 illustrated objects using the M1 pipeline and usage signals from the visiting and discovery milestones.

**Deliverables and tasks.** Expand across subjects, institutions, and eras, reviewing series, photographs, provenance, and licenses. Add supplementary sources where evidence gaps were observed. Estimate translation in advance and generate vectors only for representations missing from the cache, within the authorized cap. Measure database storage across versions, compute use, photo and variant sizes in bytes, transfer per warm and cold session, and cache behavior at the public destination. Rehearse publishing and rolling back a release.

**Acceptance.** The release manifest and exclusion report quantify the accepted collection and its subject, institution, and period breakdowns. Every illustrated record has three presentations, a verified photo, and credits. Integrity checks and proportionate editorial review pass. The independent discovery sample remains findable and grounded after expansion. Measured capacity and terms of use support the selected scale. The publishing command promotes the validated release and rolls back the pointer during a rehearsal that respects revocations. If the collection that meets the quality and capacity requirements is smaller, record the shortfall for launch review.

**Authorizations.** Approve additional offline budget only if new hashes or translations require it. Authorize uploads at scale and, if Neon prevents delivery, review the free alternative, terms, and provider access. Any payment card, paid plan, or source requiring special handling needs a separate decision before use.

## M7 — Deployment

**Status.** Complete on December 6, 2026. Production AI is enabled at `museumlens.ruyguerra.dev` on revision `793594a` with collection release `local-8656081ace4d740b`. One grounded discovery, one personalized exhibition, and one cache replay during AI shutdown passed. The three paid attempts settled with no discrepancies. The cache replay added zero spend. Generated deployment URLs still require Vercel Authentication. [Production acceptance and costs](PRODUCTION.md#m7-production-acceptance)

**Goal and dependencies.** Publish the approved collection release at `museumlens.ruyguerra.dev` with verifiable AI operation. It depends on M5, M6, and authorized infrastructure access.

**Deliverables and tasks.** Confirm Vercel Hobby eligibility, Neon Free quotas, and the chosen image hosting environment. Connect GitHub, GitHub Actions, and Vercel, prepare isolated environments, control production migration, and set up DNS and TLS. Configure the PostgreSQL pool for the serverless runtime and verify reuse under moderate concurrency. Verify the trusted network header on direct requests, regional billing and provider limits, and the recipient of the configured 80% alert. Configure localized metadata, the sitemap, `hreflang`, canonical URLs, and exclusion of searches and temporary tours. Document publication, rollback, AI shutdown, reconciliation, and response to quota exhaustion. Run smoke tests in preview and production. Enable AI after successful production checks and the applicable authorization.

**Acceptance.** The domain responds over HTTPS. Visitors can use the museum in three languages, load responsive images, open original records, search, visit an editorial exhibition, and retrieve a valid cached discovery during an AI shutdown. With usage authorized, one query and one exhibition in production are accounted for verifiably and show real sources. Verify that public artifacts and routes contain no credentials, and check limits, caching, SEO, and safe telemetry. The owner can disable AI and roll back a publication while retaining conventional functionality.

**Authorizations.** Access to the GitHub account or repository and agreed visibility, Vercel Hobby, Neon Free, and the image destination. DNS zone permission and domain ownership. Approval of the editorial release, public publication, and use of the production OpenAI credential within budget. Paid access, a payment card, or enrollment outside a free plan requires specific authorization.

## Proportionate verification

| Type | Coverage and timing |
| --- | --- |
| Essential CI | Reproducible installation, linting, type checking, and building for application changes. Migrations and fixture integrity in disposable PostgreSQL when the schema or pipeline changes. Previews use fixture data and mocked responses. |
| Vitest | Normalization of IDs, queries, and filters, cache keys, reference and contract validation, budget calculations, and graceful degradation states. Prioritize errors with publication or billing impact. |
| PostgreSQL integration | Release integrity and retrieval queries by purpose, migration, idempotent reuse, concurrent reservations, and settlement with unknown usage. Reproduce failures using a mocked OpenAI provider without incurring charges. |
| React Testing Library | Controls whose behavior warrants isolated regression tests, such as language selection, enlargement with focus management, and search states. |
| Playwright and visual review | A short set of visiting workflows defined in M2, M4, M5, and M7. Manually review desktop and mobile, both themes, and reduced motion where relevant against the prototype screenshots. Run focused end-to-end checks when changing a workflow and smoke tests on the release candidate. |
| Editorial and factual evaluation | M1 evaluates translations and media by risk. M3/M4 review claims, evidence, and specimens in the independent set. M6 checks data cleanup, quality drift during expansion, and capacity. Rerun only the subset affected by changes to sources, prompts, schemas, or models, plus the publication smoke test. |

## Decisions and evidence still needed

- **Approved.** Product, stack, and reference infrastructure, including `web/`, `pg` with parameterized SQL, and transactional publication of the collection with pointer-based rollback. The Neon database and media projects are separate, subject to free availability and practical validation. The experiment anchors the exact multilingual retrieval configuration. [Architecture](ARCHITECTURE.md) · [Retrieval decisions](../research/retrieval-evaluation/PRODUCT-DECISIONS.md)
- **Proposed details.** Hosted behavior of cache invalidation, reservation and retention settings, and function timeouts, as described in the architecture. Invoke the image delivery fallback only if a concrete blocker arises. [Architecture](ARCHITECTURE.md)
- **To validate.** Luna in the project and all three languages, pool behavior on Vercel, access to Neon Free projects, Object Storage delivery without a payment card, actual transfer, and Hobby eligibility. Neon transfer is the most sensitive infrastructure constraint. Photo delivery capacity may still limit scale or require the fallback. [Luna](https://developers.openai.com/api/docs/models/gpt-6-luna) · [Neon](https://neon.com/pricing) · [Vercel Hobby](https://vercel.com/docs/plans/hobby)
