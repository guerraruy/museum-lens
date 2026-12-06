# Production runbook

The museum launched on December 6, 2026 on Vercel Hobby. Promoted deployment `dpl_HLJKgvL6BktSkvjdrbYN1Z17Btfp` runs application commit `a1e0f524c2249eeda4515ea472a1f2014d1ec03a` and reads the active Neon Free launch release in Frankfurt. Vercel Authentication protects the generated deployment URLs. Automatic production-domain assignment is off, and the default `.vercel.app` hostname redirects to the canonical domain. Production AI is disabled pending separate owner approval. [Public museum](https://museumlens.ruyguerra.dev) · [Protected evaluation](https://museum-lens-5adiqwyf0-guerraruys-projects.vercel.app)

The launch manifest is `scripts/collection/.cache/launch.json`, with SHA-256 `8656081ace4d740b112a6b784bec6b5659bb937735783d0db16941dc0cbe3e0c`. It reproduces release `local-8656081ace4d740b` with 4,984 illustrated objects, 503 complementary records, 14,952 presentations, 5,487 existing vectors, and four revision-bound editorial tours. Keep the manifest and its 10,000 WebP variants in protected storage outside Git. [Collection provenance and local acceptance](COLLECTION.md#m6-local-launch-release)

## Database and collection

In the Neon production project, select the production branch, database `museumlens`, and the database owner role. In **Connect**, turn connection pooling off. Store the direct URL as `MIGRATION_DATABASE_URL` in the ignored `db/local/.env.production` with permissions `0600`. Set the URL parameter `sslmode=verify-full`. The two role URLs created below are also written to an ignored file with permissions `0600`. Keep them in owner-controlled storage.

Run these commands from `web/` with Node.js 24 and dependencies installed via `npm ci`.

```sh
node --env-file=../db/local/.env.production scripts/database.mjs migrate
node --env-file=../db/local/.env.production scripts/database.mjs access
node --env-file=../db/local/.env.production.roles scripts/collection.mjs \
  --neon import ../scripts/collection/.cache/launch.json
```

The migrator owns the schema, the direct importer can write only collection tables, and the pooled reader can read the catalog and operate the online AI guard. The import commits an isolated staging release and can be retried after interruption. All records and vector values come from the reviewed package. The migrations create an empty online accounting environment with the public switch off. The source database, its query caches and identifiers, saved personalized exhibitions, and offline spending files stay local.

Once the media upload is verified, activate the release and check the pooled connection.

```sh
node --env-file=../db/local/.env.production.roles scripts/collection.mjs \
  --neon activate ../scripts/collection/.cache/launch.json
node --env-file=../db/local/.env.production.roles scripts/collection.mjs --neon inspect
node --env-file=../db/local/.env.production.roles --conditions=react-server \
  scripts/database.mjs check
```

Activation verifies the imported release and local media hashes before updating `active_release` in one transaction. Record `pg_database_size(current_database())`, counts for the active release, and the hosted project’s PostgreSQL and public transfer usage in the Neon Console. Validate editorial tour references in the hosted application.

The initial hosted activation validated all 5,487 records. PostgreSQL 17.12 with pgvector 0.8.7 reported **144,228,352 bytes (144.23 MB)** for the database. All six migrations were applied. Direct migrator and importer connections and the pooled reader negotiated verified TLS 1.3. The reader has read-only catalog access. The production accounting tables started empty, and the database AI switch is off.

## Media pilot and upload

The selected provider is Neon Object Storage in the separate Frankfurt `museumlens-media` project. The bucket `museumlens-photos` has **Public read** access. Use a branch-scoped `storage:write` credential for uploads. In the ignored `db/local/.env.media`, keep `AWS_ACCESS_KEY_ID` (the token ID), `AWS_SECRET_ACCESS_KEY`, `AWS_ENDPOINT_URL_S3`, and `AWS_REGION`. Load these variables in the uploader’s shell with a dedicated AWS CLI configuration that uses S3 path-style addressing. Set `AWS_REQUEST_CHECKSUM_CALCULATION` and `AWS_RESPONSE_CHECKSUM_VALIDATION` to `when_required` for the Neon endpoint. The app uses only `MUSEUMLENS_MEDIA_BASE_URL`, the public HTTPS branch endpoint plus `/museumlens-photos/`. Revoke the upload credential when the upload is finished. [Neon buckets](https://neon.com/docs/storage/buckets) · [Storage credentials](https://neon.com/docs/storage/authentication)

Select the compact and large variants of an illustrated Smithsonian record and a Deutsches Museum record from the launch manifest. Stage those existing files under `catalog-media/` in a temporary directory. Capture the media project’s Network transfer baseline. Using the upload credential, copy the pilot directory with the following options.

```sh
aws s3 cp "$MUSEUMLENS_PILOT_DIR/catalog-media/" s3://museumlens-photos/catalog-media/ \
  --recursive --content-type image/webp --cache-control 'public, max-age=31536000, immutable'
```

Use the anonymous URLs in a fresh desktop and high-density mobile browser. Compare dimensions, SHA-256, MIME type and size to the manifest. Record `Cache-Control`, `ETag`, repeat browser transfer, and a conditional request if supported. Check the media project’s transfer meter after its reporting delay. Record the observed window and any rounding. A browser’s total page transfer includes HTML, JavaScript, and fonts. Count media-origin response bytes separately from browser cache hits and page totals.

The pilot used both derivatives of the Smithsonian Hubble model (CC0) and the Deutsches Museum IBM 650 (CC BY-SA 4.0). All four anonymous GETs returned `image/webp`, the expected dimensions and SHA-256, and `Cache-Control: public, max-age=31536000, immutable`. They transferred **805,308 bytes of image bodies** from the Neon origin. Conditional requests returned `304` with empty bodies. The desktop Chromium pilot chose the 46,112-byte compact IBM image and the 3× mobile pilot chose the 242,948-byte large image. Chromium reported 46,409 and 243,462 bytes of cold image network transfer respectively, and zero on the repeat view. These measurements cover the sample image requests. A provider-metered delta for the individual pilot is unavailable from the Neon Free project usage API. [Neon consumption metrics](https://neon.com/platforms)

Neon serves public buckets from their own region and counts image-origin transfer against the project’s 5 GB monthly allowance. An exhausted media project can stop serving images through the reset while the separate database project remains available. The previously measured 1.17 MB desktop and 2.65 MB high-density mobile visits imply roughly 4,270 or 1,885 cold visits if their entire page transfers were metered as image bytes. Those are conservative planning figures. Use observed media-origin bytes for the actual estimate. [Neon usage limits](https://neon.com/faqs/free-plan-limits-and-quotas) · [Object Storage delivery](https://neon.com/docs/storage/overview) · [Neon platform terms](https://neon.com/platform-terms)

If anonymous delivery, caching, measured transfer, or account restrictions make Neon impractical, run the same pilot on the approved Cloudflare Pages Free direct-upload contingency. Its published 20,000-file and 25 MiB per-file limits fit the launch file count and variant sizes. Use Wrangler for the full upload and a static `_headers` rule for `/catalog-media/*` with the same cache policy. Check the applicable Developer Platform terms, account access, actual cache behavior, and whether the metrics support a transfer estimate. [Cloudflare limits](https://developers.cloudflare.com/pages/platform/limits/) · [Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/) · [Developer Platform terms](https://www.cloudflare.com/service-specific-terms-developer-platform/)

After the selected pilot passes, upload the release files with the same metadata. For Neon, from the repository root use the following command and verify the hosted object count and total bytes, plus anonymous GETs and checksums for the pilot and a small set of additional variants. Keep existing immutable keys for rollback. Original source and asset credits, licenses, and associations travel with the collection.

The completed hosted inventory matches all **10,000 WebP keys and sizes**, totaling **521,957,474 bytes (521.96 MB)**. The upload credential can now be revoked in the `museumlens-media` production branch under **Credentials**. The app uses anonymous reads from the public bucket and has no storage credentials.

```sh
aws s3 sync web/public/catalog-media/ s3://museumlens-photos/catalog-media/ \
  --exclude '*' --include '*.webp' --content-type image/webp \
  --cache-control 'public, max-age=31536000, immutable'
```

## Protected evaluation and publication

Use the existing personal GitHub repository `guerraruy/museum-lens` and owner’s Vercel Hobby scope. Confirm the Vercel GitHub App has access to this repository. Configure Next.js with Root Directory `web/`, Node.js 24, Fluid Compute, and the committed Frankfurt region. Keep Vercel Authentication **Standard Protection** enabled. Disable automatic production-domain assignment to keep promotion under owner control. If linking Git would trigger a public production alias before protection is in place, stage the first build from a clean checkout of the exact approved Git commit with `vercel deploy --prod --skip-domain`, then connect Git with automatic production promotion disabled. Source checkouts used for deployment must contain only tracked files. [Vercel Hobby conditions](https://vercel.com/docs/plans/hobby) · [Repository integration](https://vercel.com/docs/git) · [Deployment protection](https://vercel.com/docs/deployment-protection) · [Staged deployment](https://vercel.com/docs/cli/deploy#skip-domain)

| Environment variable | Setup |
| --- | --- |
| `DATABASE_URL` | Sensitive, pooled Neon reader URL. Set in Production for the staged evaluation. Use an isolated database for any separate Preview environment that needs data. |
| `MUSEUMLENS_MEDIA_BASE_URL` | Anonymous HTTPS directory that contains `catalog-media/`. |
| `MUSEUMLENS_PUBLIC_ORIGIN` | Production uses `https://museumlens.ruyguerra.dev`. A pre-launch evaluation can leave this empty. |
| `MUSEUMLENS_PUBLIC_AI_ENABLED` | Set `false` until AI activation is explicitly approved. |
| `MUSEUMLENS_PUBLIC_VISITOR_SECRET` | Sensitive, server-only. Generate a 32-byte value with `openssl rand -hex 32`. Use a separate value if configuring a separate Preview. |
| `MUSEUMLENS_PUBLIC_CACHE_SECRET` | Sensitive, server-only. Generate a second distinct 32-byte hex secret for Production. |
| `MUSEUMLENS_PUBLIC_NETWORK` | Production uses `vercel-direct`. Vercel receives public traffic directly through the DNS-only hostname. |
| `MUSEUMLENS_PUBLIC_API_KEY` | Reserved for the owner-entered replacement key as a Secret in the Production environment. Unset at launch. |
| `MIGRATION_DATABASE_URL`, `MUSEUMLENS_COLLECTION_DATABASE_URL`, `MUSEUMLENS_USAGE_ADMIN_DATABASE_URL` | Owner workstation only. Use direct URLs and the appropriate owner or importer role. |

Keep the Vercel system environment variables enabled. Leave development and offline API credentials out of hosted environments. With the database switch off and the evaluation key absent, validate the unique deployment URL rejects anonymous access and works for the signed-in owner. Check home and filtered gallery in all three languages, pagination, a Deutsches Museum and a Smithsonian record, the light theme, mobile image enlargement, original references and licenses, editorial visits, the technical panel for a catalog search, and a discovery that falls back with AI off. Check security headers, signed cookie attributes, origin validation, and an empty production attempts ledger. Measure first database-backed response after Neon idles and several warm or concurrent reads. Inspect the Vercel function region and Neon pool metrics. Use one controlled pair of requests and the resulting pseudonymous admission counters to verify Vercel’s trusted header handling without recording the header value. [Vercel request headers](https://vercel.com/docs/headers/request-headers)

Hosted acceptance covered the English home and Smithsonian hero, Italian filtering and pagination, the Brazilian Portuguese IBM record and enlargement on mobile, both themes, all four editorial tours in the catalog, and the original citations in the telegraphy tour. Catalog discovery returned the pause notice and rendered its expandable technical panel. Vercel reported successful cold and warm discovery invocations in `fra1`. The evaluation disallows crawlers and marks temporary visits `noindex`. Cross-origin POSTs returned `403`. The signed visitor cookie had `Secure`, `HttpOnly`, `SameSite=Lax`, `Path=/`, and a 24-hour lifetime. Two direct requests with different client-supplied forwarding headers produced one shared network counter and two distinct visitor counters. Temporary test access was revoked, and anonymous requests to the evaluation URL redirect to Vercel authentication.

After 335 seconds of inactivity, the protected home returned the complete collection in **1,125 ms to first byte**. Two warm reads took **200 ms and 138 ms**. The pooled SQL check showed that the Neon compute had started one second earlier. The production database switch was off and the paid-attempt count was zero after acceptance.

The `ruyguerra.dev` Cloudflare zone has a single launch record, a DNS-only CNAME from `museumlens` to `3a2d6c6f43b8e5e0.vercel-dns-017.com` with TTL Auto. Vercel verified the CNAME and issued the TLS certificate before promotion. Public acceptance confirmed unauthenticated HTTPS, the HTTP redirect, all three languages, gallery and editorial navigation, public WebP delivery, and the AI-disabled catalog fallback. Canonical and Open Graph URLs, localized `hreflang`, and `robots.txt` point to the public domain. The sitemap contains 14,985 localized canonical URLs. Temporary exhibitions carry `noindex`, and free-form results use POST. Both the original evaluation and the promoted deployment's generated URL still require Vercel sign-in. The production ledger recorded zero paid attempts after publication.

For future releases, stage the approved application revision with the intended production environment and confirm its collection revision. Use the protected deployment URL for owner checks. Promote the approved deployment to the existing public domain and repeat the focused publication checks.

## AI controls and reconciliation

In the existing **MuseumLens Production** OpenAI project, the owner creates a dedicated restricted key. The adapter sends `POST /v1/embeddings` and `POST /v1/responses`. Allow Embeddings and Responses write, and Models read if needed for model inspection. Keep other endpoint permissions off. In project Limits, enable only the required models `text-embedding-3-large` and `gpt-6-luna`, set a US$5.00 monthly spend limit, enable provider-side enforcement where available, and add an 80% alert to the owner’s email. Verify delivery settings and the correct project, region, Standard rates, and cache-token categories. Provider usage enforcement may lag. The application’s transactional guard runs before dispatch. [OpenAI project limits and email alerts](https://help.openai.com/en/articles/9186755-managing-projects-in-the-api-platform) · [Key permissions](https://developers.openai.com/api/docs/guides/rbac) · [Generation pricing](https://developers.openai.com/api/docs/models/gpt-6-luna) · [Embedding pricing](https://developers.openai.com/api/docs/models/text-embedding-3-large)

The versioned migration sets US$0.50 per UTC day, US$5.00 per UTC month, 10 paid discoveries and three personalized exhibitions per visitor per UTC day, and two concurrent paid operations globally. Cache hits bypass paid visitor allowances and still pass request admission. At US$4.00 monthly settled spend, the guard records a durable warning and emits a Vercel Runtime Logs entry. Check the durable `monthlyWarning` via `status` and keep the OpenAI project alert enabled for email delivery. Vercel Hobby retains runtime logs for one hour.

From `web/`, use the hosted role file for status and the owner connection for changes. The owner connection file can set `MUSEUMLENS_USAGE_ADMIN_DATABASE_URL` explicitly. When absent, the CLI uses that file’s `MIGRATION_DATABASE_URL`.

```sh
node --env-file=../db/local/.env.production.roles --conditions=react-server --import tsx \
  scripts/usage.ts status --scope=production
node --env-file=../db/local/.env.production --conditions=react-server --import tsx \
  scripts/usage.ts disable --scope=production
```

The owner can enter the dedicated replacement key directly in **Vercel → museum-lens → Settings → Environment Variables** as `MUSEUMLENS_PUBLIC_API_KEY`, with type **Secret** and **Production** as the only target. Keep the environment and database switches off while preparing the key. After explicit activation approval, stage with `MUSEUMLENS_PUBLIC_AI_ENABLED=true` in Production, verify the limits and configuration, and promote the approved build. Run the same owner command with `enable` after verification. Run the separately authorized minimal discovery and exhibition checks and verify ledger receipts. If an issue occurs, use `disable` immediately. Also return the Vercel flag to `false` before the next deployment. Confirm conventional browsing and editorial visits continue.

Use the same CLI with `pending` to list unknown reservations and `prune` for expired visitor and cache data. With the direct owner connection, use `reconcile --attempt=<uuid> --nanos=<integer> --evidence=<receipt>` only after verifying a specific dispatch charge. Use `review --attempt=<uuid> --evidence=<receipt>` after investigating a discrepancy or provider block. Keep unresolved reservations until there is per-attempt evidence. [Detailed Budget Guard commands](DISCOVERY.md#public-ai-access-and-owner-controls)

## Quotas, updates, and recovery

- Inspect Vercel Usage, both Neon project Overviews, and OpenAI project Usage. Neon Free includes 1 GB of PostgreSQL storage, 100 CU-hours and 5 GB monthly public transfer per project, plus 5 GB object storage in the media project. Idle database compute scales to zero after five minutes. Compute or transfer exhaustion can suspend the affected project until its monthly reset. [Neon free-plan limits](https://neon.com/faqs/free-plan-limits-and-quotas)
- For an update, keep the current manifest, app commit, and media available. Stage the reviewed package and upload its additional immutable media. Verify anonymous delivery, run `collection --neon activate <manifest>`, then check object counts, citations, and tours. Release-bound caches expire naturally.
- For an app rollback, disable AI and select the last approved production deployment in Vercel. For a collection rollback, activate the previous hosted validated manifest with its matching media available. The initial hosted release may be the only hosted rollback target. Use Neon restore history or the retained manifest and media for recovery. Keep the operating ledger on its original database timeline when recovering collection data.
