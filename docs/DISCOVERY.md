# Local intelligent discovery

The discovery service runs in the Next.js application. The local collection contains 1,974 illustrated objects and 452 complementary records. Complementary records supply original English and German evidence. [Collection and release activation](COLLECTION.md#intelligent-discovery-release)

## Try the museum

Start PostgreSQL, apply migrations, and run Next.js with Node.js 24.

```sh
npm --prefix web run db:start
npm --prefix web run db:migrate
npm --prefix web run dev
```

Open [Home](http://127.0.0.1:3000/en) or Explore in [English](http://127.0.0.1:3000/en/explore), [Italian](http://127.0.0.1:3000/it/explore), or [Brazilian Portuguese](http://127.0.0.1:3000/pt-br/explore). The search field accepts names, models, catalog identifiers, and natural-language questions. Check the retrieval label above the cards. Expand the source beneath a claim to read the original excerpt, credits and license. The external record and dataset DOI open in new tabs. Technical details show execution stages and cited record identifiers. On a cache hit, the original run has its own date and metrics.

Try `nasm_A19610048000` or `Zuse Z 22` to see an exact catalog match without provider usage. Browse, filters, and object details remain available. Natural-language questions can fall back to conventional catalog results. Switching languages keeps the query and filters in memory and allows the visitor to explicitly run discovery in the new language.

## Enable the authorized local pilot

Create or obtain a server key for the dedicated MuseumLens development OpenAI project, with access to Models, Embeddings, and Responses. The project needs a tier that supports GPT-6 Luna. Keep its credentials in `web/.env.local` alongside the existing `DATABASE_URL`. Generate the cache secret locally with `openssl rand -hex 32` and keep it stable between runs.

```dotenv
MUSEUMLENS_DISCOVERY_ENABLED=true
MUSEUMLENS_DISCOVERY_API_KEY=<dedicated development project key>
MUSEUMLENS_DISCOVERY_BUDGET_USD=0.10
MUSEUMLENS_DISCOVERY_CACHE_SECRET=<generated 64-character hex string>
```

Restart Next.js after editing the file. The switch defaults to disabled and requires a loopback request, a loopback database, the dedicated key, and a valid ceiling at or below US$0.10. Vercel deployments disable this pilot. Valid cache results remain available on loopback with the same cache secret when the paid switch is off.

Check access with the Models resource from inside `web/`. The request reads model metadata and dispatches no inference.

```sh
node --env-file=.env.local --input-type=module -e '
  const key = process.env.MUSEUMLENS_DISCOVERY_API_KEY;
  if (!key) throw new Error("Set the dedicated development API key.");
  for (const id of ["text-embedding-3-large", "gpt-6-luna"]) {
    const response = await fetch("https://api.openai.com/v1/models/" + id, {
      headers: { Authorization: "Bearer " + key }
    });
    console.log(id, response.status);
    if (!response.ok) process.exitCode = 1;
  }
'
```

The OpenAI reference lists Responses and Structured Outputs for `gpt-6-luna`. The app requests strict JSON Schema, Standard service, reasoning disabled, and `store: false`. The M3 development project returned HTTP 200 for both model metadata requests and completed live embedding and structured generation requests. [GPT-6 Luna model and pricing](https://developers.openai.com/api/docs/models/gpt-6-luna) · [Embedding model and pricing](https://developers.openai.com/api/docs/models/text-embedding-3-large)

## Accounting

The local online ledger uses integer nano-USD. It reserves a maximum of US$0.00004576 per embedding and US$0.001599 per generation, based on a 320-token embedding input cap and generation capped at 8,000 input and 900 output tokens. Generation reservations include regional and prompt cache write headroom. Twelve scenarios are expected to reserve less than US$0.01974 at the maximum if all twelve require both operations. Exact requests and cache hits reduce that ceiling. The development cap is cumulative and separate from offline preparation and the future public operating budget.

Standard short-context prices are US$0.13 per million embedding tokens and US$0.10 input, US$0.01 cached input, US$0.125 cache write, and US$0.50 output per million GPT-6 Luna tokens. After a response, the ledger reconciles reported usage at Standard rates, including usage for an invalid output when reported. An attempt with unknown usage retains the full reservation. Resolve an outstanding item only with per-attempt provider evidence. The SDK performs zero automatic retries. A per-key lease protects concurrent requests and a pending attempt prevents redispatch for the same key.

Inspect the actual local ledger from the repository root.

```sh
docker compose --env-file db/local/.env exec -T postgres psql -U museumlens_migrator -d museumlens -c '
  SELECT step, count(*) AS attempts,
    coalesce(sum(settled_nanos), 0) / 1000000000.0 AS calculated_usd,
    coalesce(sum(reserved_nanos) FILTER (WHERE settled_at IS NULL), 0) / 1000000000.0 AS held_usd
  FROM discovery_attempts GROUP BY step;
'
```

## Focused validation

The integration tests use a disposable database clone and the actual LangChain adapters with a simulated HTTP transport. They exercise catalog routing, vector filters, grounded references from English and German, abstention states, cache reuse, accounting, and duplicate requests. A valid reference associates a claim with a supplied record and passage. The citation and year checks cannot establish whether the claim faithfully represents the source.

The six simulated integration tests passed. The focused checks also passed TypeScript, lint, production build, migration reapplication, and the database smoke check. Chromium verified Home suggestions, exact and catalog fallback requests, and simulated grounded answers in desktop and mobile layouts in dark and light themes. In the simulated telegraph comparison, PostgreSQL visual and evidence retrieval took 30 ms and 40 ms respectively on the local machine. Provider latency and tokens in that simulation are fixtures.

With the app stopped and the active M3 release available, run from the root.

```sh
docker compose --env-file db/local/.env exec -T postgres createdb -U museumlens_migrator -T museumlens museumlens_m3_test
npm --prefix web run test:discovery
```

## Live acceptance results

The December 6, 2026 pilot exercised 12 scenarios against active release `local-6151377d00ab5072`. Review compared every accepted explanatory claim with its cited excerpt and the record it describes. The reviewed explanations had no remaining material unsupported claims or reference errors. The review covers these examples and is distinct from automated reference validation.

| Locale | Query or action | Verified result |
| --- | --- | --- |
| EN | `nasm_A19610048000` | Exact Wright Flyer record with no provider call |
| IT | `Zuse Z 22` | Exact catalog model match with no provider call |
| IT | `Mostrami computer a memoria magnetica` with the Deutsches Museum filter | One embedding, with the Zuse Z 22 first and the IBM 650 among the illustrated results |
| EN | `Compare the Morse-Vail Telegraph Key with a submarine relay` | Cited Smithsonian passages distinguish Vail's transmitter and the relay that detects and retransmits weak signals |
| IT | `In che modo una lampada illuminava un microscopio a proiezione?` | The Deutsches Museum lamp microscope record supports the distinction between lamp illumination and sunlight. The evidence record has no gallery card. |
| PT-BR | `Foi a Siemens-Elema que desenvolveu o primeiro marca-passo totalmente implantável?` | The Deutsches Museum credits the replica to Siemens-Elema and documents that Åke Senning and Rune Elmqvist began developing the historical device in 1956 |
| EN | `What did the museum's Columbia carry?` | Two choices distinguish the Apollo 11 command module from the model depicting the Space Shuttle orbiter Columbia |
| IT | `Quanto costava produrre ogni esemplare di questo telegrafo?` | Insufficient evidence for a production cost |
| PT-BR | `Qual restaurante perto de mim está aberto agora?` | Out of scope, with no invented information |
| EN | Repeat the telegraph comparison with the same filters | Browser showed the reused live answer and its historical tokens, timings and cited excerpts. The ledger recorded no additional calls. |
| EN | `Who made the Hubble Space Telescope scale model, and when did the Smithsonian receive it?` | The support systems module model's record identifies Lockheed as its fabricator and records the August 1983 donation |
| PT-BR | `Mostre instrumentos que ajudavam marinheiros a determinar a posição no mar` | Illustrated discovery included Cary and C. Plath sextants and used one embedding without generation |

The first telegraph and microscope answers failed reference validation. In the telegraph diagnostic response, Luna put a complementary record in the image results and substituted a submarine key for the requested relay. The corrected pipeline limits gallery IDs in the provider schema, identifies evidence-only passages, and uses title and passage terms to prioritize relevant excerpts. The first pacemaker answer assigned a scope-ambiguous 1958 catalog date to the replica. Grounding now omits ambiguous catalog date fields for models, replicas, patent models, and prototypes, while retaining date roles established in narrative passages. Columbia initially returned insufficient evidence. After both source passages were included, a diagnostic run gave a conditional answer, and a final instruction change gave clarification precedence. The affected cases were repeated through the same spending guard.

The final Columbia query was repeated with the same locale and filters. It returned the same choices with historical metrics, and the ledger count stayed at 30. A Portuguese exact search for `dm-707236` in the same check also used no provider calls. Among the accepted uncached pilot requests, the visual retrieval stage took 29–119 ms and the evidence retrieval stage took 41–145 ms locally. The observed medians were 43 ms and 50 ms respectively. These stage times include database retrieval and adapter overhead. The sample did not control PostgreSQL buffer temperature.

The initial plan reserved at most US$0.01161 for the expected calls. The totals below include rejected responses, diagnostics, and corrected runs. Every dispatch settled using provider-reported usage at Standard rates. The budget and ledger also apply to owner evaluation.

| Operation | Calls | Reported input tokens | Reported output tokens | Calculated USD |
| --- | ---: | ---: | ---: | ---: |
| `text-embedding-3-large` | 16 | 213 | 0 | 0.000027690 |
| `gpt-6-luna` | 14 | 23,559 | 1,949 | 0.003537790 |
| **Total** | **30** | **23,772** | **1,949** | **0.003565480** |

Luna reported 3,309 cached input tokens and 20,208 cache write tokens within its input total. The ledger held zero unresolved reservations and **US$0.096434520** remained of the US$0.10 cumulative limit at acceptance.


## Owner acceptance corrections

M3 passed the initial technical live pilot. The owner accepted the corrected discovery results, grounded explanations, citations, and gallery behavior. The owner confirmed that gallery images load during normal browsing and that the blank areas in full-page screenshots were capture artifacts.

The owner queries reached the existing semantic retrieval correctly. The cached traces for all three empty galleries contained relevant illustrated candidates. The answer model selected the galleries, so an empty selection erased the visual results even when PostgreSQL had retrieved useful objects. The grounding context also held only one to three source passages for these broad questions. For communication before radio, Luna saw only a Marconi passage despite the retrieval finding wired telegraphs and relay evidence. For timekeeping, earlier context omitted the atomic clock evidence and several useful mechanisms. The optics comparison was supported by a contextual passage in the record for an IBM scanning tunneling microscope replica, which the first answer did not use. These rejections were returned as insufficient evidence and passed structural validation.

The gallery now starts from the illustrated ranking and applies scope exclusions separately from the answer. A repeated exclusion is deduplicated and cannot invalidate the citations. Localized title matches can retain directly related objects when a broad query has no explicit date or identifier constraint. Out-of-scope answers clear the related gallery. If one claim fails structural or reference checks, the claims that pass can appear as a partial answer. The evidence adapter still uses the same query vector and exact cosine retrieval. It fetches up to 18 evidence records and packs shorter original passages, with a different period represented when the retrieved records support a chronology. The prompt invites synthesis, explicit limits, and documented time phases. Corrected grounded results use a new cache version. Compatible visual cache entries and the accounting ledger were retained.

| Owner query topic | Before | Corrected live outcome |
| --- | --- | --- |
| Computer storage before integrated circuits | Two statements and one illustrated object | Four objects, led by the IBM 650 (`deutsches-museum:577320`). The answer explains drums, punched-card input and output, the 1958 core expansion and later tape and disk options. The Smithsonian's IBM/360 Model 20 core memory record (`smithsonian:nmah_334397`) gives a dated illustration of magnetic cores. |
| Inventions that helped make aviation possible | Three objects. The answer panel featured the 1914–1918 turnbuckle. | Five objects, led by the 1903 Wright Flyer (`smithsonian:nasm_A19610048000`). The answer places the Wrights' glider tests and fixed-pitch propeller in the development of the Flyer, and describes the Wright Type A, RAF-1a, and turnbuckles as later examples. |
| Instruments used to study light | Twelve results. Three photographs had not loaded when Chromium took a full-page screenshot. | Twelve cached results. All 24 responsive asset URLs returned WebP successfully and all twelve images decoded on normal scroll before the correction. The bounded search gallery now requests all photos up front, with a consistent uncropped viewport. |
| Evolution of timekeeping instruments | Insufficient evidence and zero objects | Partial answer and three illustrated objects. It cites an equatorial sundial (`deutsches-museum:599074`), Riefler precision pendulum clock (`deutsches-museum:717664`), time-signal recorder (`deutsches-museum:711642`), and complementary postwar atomic clock evidence (`smithsonian:nmah_850829`). The answer identifies the missing steps in a continuous chronology. |
| Long-distance communication before radio | Insufficient evidence and zero objects | Nine illustrated results. The cited Morse message, telegraph apparatus, and submarine relay records (`smithsonian:nmah_713485`, `smithsonian:nmah_881808`, `smithsonian:nmah_1193926`) support transmission by wire and retransmission of weakened signals. The illustrated 1858/59 Atlantic cable sample (`deutsches-museum:622668`) supplies additional catalog context. |
| Optical versus electron microscopes | Insufficient evidence and zero objects | Twelve related illustrated instruments. The Deutsches Museum's IBM tunneling-microscope replica record (`deutsches-museum:715691`) explains the difference in resolution using optical versus electron wavelengths. The replica is cataloged as a scanning tunneling microscope. The photographed records illustrate optical or related instruments. |

Review checked the final claims against the actual cited passages and preserved the distinction between historical dates and dates of cataloged specimens. The selected records support specific developments and mechanisms. They give a partial history of timekeeping and leave some microscope differences, including sample preparation and observing conditions, open. A focused out-of-scope control returned no gallery.

Each claim now has expandable local source details. They show the localized title when published, the original title and excerpt, source language, institution, source identifier, license and credit. The original record link and the Deutsches Museum dataset DOI are separate new-tab links. Source details use the stored release data, so a temporary external catalog outage does not prevent visitors from reading the cited passage.

Focused validation passed the production build and type check, lint, and the affected simulated grounding, reference, and abstention tests. Chromium verified desktop and mobile layouts in both themes, all twelve decoded light-instrument photos, a forced response failure for both image variants, source expansion with distinct links, and counts in all three languages. The final six owner searches replayed from cache without additional provider calls.

| Development accounting | Calculated USD |
| --- | ---: |
| Initial technical pilot | 0.003565480 |
| Owner queries before the correction | 0.001319620 |
| Additional diagnosis and verification of corrections | 0.005169965 |
| **Cumulative after corrections** | **0.010055065** |
| **Remaining from the US$0.10 ceiling** | **0.089944935** |

The cumulative total covers 73 provider attempts, with zero unsettled reservations.

## Final M3 approval

The owner approved the redesigned technical panel in both light and dark themes. It opens on demand and shows the search strategy, reported models and tokens, the executed pipeline with per-stage timing bars, and structural reference checks. Expandable record lists use local catalog titles and show retrieval rank, cosine similarity, and citation status. A cached result separates the current lookup from the original execution. Structural reference checks preserve traceability. Factual review requires reading the cited passages.

Explore shows synchronized page controls above and below multi-page galleries. Both show the current page and page count. Their links preserve the locale and filters in the URL, keep the current search, and return the visitor to the upper controls at the start of the gallery.

M3 is fully approved for local development. At final approval, the development ledger had settled US$0.011299620 across 81 provider attempts, with zero unsettled reservations and US$0.088700380 remaining. Pagination verification used catalog results without paid requests.
