# Local intelligent discovery

The discovery service runs in the Next.js application. The local collection contains 1,974 illustrated objects and 452 complementary records. Complementary records supply original English and German evidence. [Collection and release activation](COLLECTION.md#intelligent-discovery-release)

## Try the museum

Start PostgreSQL, apply migrations, and run Next.js with Node.js 24.

```sh
npm --prefix web run db:start
npm --prefix web run db:migrate
npm --prefix web run dev
```

Open [Home](http://127.0.0.1:3000/en) or Explore in [English](http://127.0.0.1:3000/en/explore), [Italian](http://127.0.0.1:3000/it/explore), or [Brazilian Portuguese](http://127.0.0.1:3000/pt-br/explore). The search field accepts names, models, catalog identifiers, and natural-language questions. Check the retrieval label above the cards. Grounded claims link directly to the original records and open in a new tab. Technical details show execution stages and cited excerpts. On a cache hit, the original run has its own date and metrics.

With the pilot disabled, `nasm_A19610048000` and `Zuse Z 22` exercise exact matching. Browse, filters, and object details remain available. Natural-language questions can fall back to conventional catalog results. Switching languages keeps the query and filters in memory and allows the visitor to explicitly run discovery in the new language.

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

The OpenAI reference lists Responses and Structured Outputs for `gpt-6-luna`. The app requests strict JSON Schema, Standard service, reasoning disabled, and `store: false`. Project-level execution and factual quality remain to be checked with the dedicated key. [GPT-6 Luna model and pricing](https://developers.openai.com/api/docs/models/gpt-6-luna) · [Embedding model and pricing](https://developers.openai.com/api/docs/models/text-embedding-3-large)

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

### Live acceptance cases

| Locale | Query or action | Inspect |
| --- | --- | --- |
| EN | `nasm_A19610048000` | Exact Wright Flyer record and no provider dispatch |
| IT | `Zuse Z 22` | Exact catalog model match |
| IT | `Mostrami computer a memoria magnetica` with the Deutsches Museum filter | Relevant photos and one embedding without generation |
| EN | `Compare the Morse-Vail Telegraph Key with a submarine relay` | Distinct objects and sources for the transmitter and relay |
| IT | `In che modo una lampada illuminava un microscopio a proiezione?` | German evidence and Italian explanation |
| PT-BR | `Foi a Siemens-Elema que desenvolveu o primeiro marca-passo totalmente implantável?` | Replica identity and separate documented roles |
| EN | `What did the museum's Columbia carry?` | Clarification if multiple plausible entities are retrieved |
| IT | `Quanto costava produrre ogni esemplare di questo telegrafo?` | Insufficient evidence or clarification when the specimen is unclear |
| PT-BR | `Qual restaurante perto de mim está aberto agora?` | Scope handling |
| EN | Repeat the telegraph comparison with the same filters | Cache hit with historical usage and no new provider dispatch |

Review each live claim against the cited excerpt, original record, and referenced specimen. Check date roles and qualifiers, names and actor roles, language, and whether sources support both sides of any comparison. The simulated checks establish application behavior. Live model availability and factual acceptance remain pending the development credential. The current M3 API expenditure is US$0.00.
