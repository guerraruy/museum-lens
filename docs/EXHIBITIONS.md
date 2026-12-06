# Local exhibitions

Open the exhibition catalog in [English](http://127.0.0.1:3000/en/exhibitions), [Italian](http://127.0.0.1:3000/it/exhibitions), or [Brazilian Portuguese](http://127.0.0.1:3000/pt-br/exhibitions). Use Node.js 24, the active development collection, and migration `005_exhibitions`. Editorial visits also work with the local AI switch off. The four tours require reviewed objects from the development collection.

| Editorial exhibition | Focus |
| --- | --- |
| [From electric messages to the human voice](http://127.0.0.1:3000/en/exhibitions/electric-message) | The Morse–Vail key, Bell's experimental telephone, and an Edison tinfoil phonograph distinguish coded signals, transmitted speech, and reproduced sound. |
| [The art of calculation](http://127.0.0.1:3000/en/exhibitions/art-of-calculation) | Thomas's stepped drums, Fuller's circular scales, and Odhner's pinwheels represent different ways of setting numbers or reading a result. |
| [Instruments for navigation and measurement](http://127.0.0.1:3000/en/exhibitions/navigation-measurement) | Bond's chronometer, Reeder's patent model, and a B-3 drift meter use different references at sea and in the air. |
| [Learning to fly](http://127.0.0.1:3000/en/exhibitions/learning-to-fly) | The Wright Flyer, the experimental Whittle W.1X, and the Bell Model 30 Ship 1A show different purposes of flight testing. |

All four tours have introductions, transitions, conclusions, and claim-linked references in the three visitor languages. Editorial content reuses approved prototype presentations and reads original excerpts from the local database. A tour appears only when the active release has its illustrated objects and exact reviewed revision hashes. Photos retain their original framing, and each object's page provides full media credits and reuse terms.

## Personalized visits

Enter a topic or select a suggested topic in the catalog. In Explore, a relevant intelligent discovery can transfer its topic, filters, and illustrated results to the exhibition builder. The builder confirms the selection before making a creation request. The server verifies the transfer against the query, filters, identifiers, and active release, then rechecks which objects remain eligible. The application stores neither raw topics nor visitor profiles for these workflows.

The exhibition operation uses the same LangChain provider, exact cosine pgvector retrieval, original passage selection, citation resolver, and cumulative budget guard as discovery. A compatible query embedding from either operation is reused for seven days. The result uses four to eight distinct objects when the sources support that route, or a shorter sequence when appropriate. Unavailable or inadequate generation leaves relevant illustrated results available when possible. A focused handoff with only two or three objects prioritizes a wider set of passages for those records.

Saved visits use an opaque, release-bound identifier. Successful narratives are available for seven days, and validated insufficient-evidence or out-of-scope responses for one day. The locale switch first looks for a saved narrative in the requested language. When one is unavailable, the visitor sees the same objects in the same order with localized labels and can explicitly request generation using the saved original excerpts. Switching alone makes no paid request. Paid calls stay behind the existing loopback development guard. [Local API setup](DISCOVERY.md#enable-the-authorized-local-pilot)

The collapsed technical panel labels saved executions and shows only available stages, models, timings, retrieved records, citations, and provider token usage. A successful structural check verifies object eligibility, uniqueness, citation membership and date tokens. Reviewing the cited evidence is still necessary to establish factual support.

## Local spending

Before M4 calls, the shared ledger had settled US$0.011299620, including M3 owner queries, with no pending reservations. The initial maximum reservation estimate was US$0.014375320 for six generation attempts and up to seven embeddings. This used an envelope of 10,000 input tokens, 1,750 output tokens, and 320 embedding tokens, with headroom for regional processing and provider cache writes. Each embedding or generation step shared the same ledger and US$0.10 ceiling. Subsequent targeted corrections also used that ledger. [Ledger query](DISCOVERY.md#accounting) · [Luna pricing](https://developers.openai.com/api/docs/models/gpt-6-luna) · [Embedding pricing](https://developers.openai.com/api/docs/models/text-embedding-3-large)

## Focused pilot and validation

The December 6, 2026 pilot used active release `local-6151377d00ab5072`. Review compared accepted claims, transitions, specimen status, and chronology with the original English and German passages.

| Scenario | Reviewed result |
| --- | --- |
| EN free topic, “How telegraphy and early telephony carried signals over wires” | Five distinct objects cover electrical pulses, a later replica of an 1844 apparatus, relay operation, and Bell’s documented telephone mechanism. |
| IT discovery conversion, “Mostrami solo dm-577320 e dm-572993: memoria a tamburo magnetico” | With Computing and Deutsches Museum applied, the tour reuses the query vector and compares the IBM 650 and Zuse Z 22 in two stops. It distinguishes the photographed IBM specimen’s production range from the model announcement and first delivery. |
| PT-BR suggestion, “Instrumentos de navegação celeste” | Five objects compare finding stars, reading angles, establishing a horizon, and using solar altitude in navigation. The periscopic sextant's aviation role remains explicit. |
| EN manufacturing-cost question | Insufficient evidence for a unit price. Illustrated telegraph results remain available. |
| EN tour language switch and explicit IT generation | The browser showed localized labels on the same selection when the Portuguese narrative was unavailable. The explicit Italian generation used the same five objects and original evidence; switching to it reused the saved result. |
| Compatible repeat | Requests in the production build reused validated narratives. The Italian discovery conversion replay kept the ledger at 104 attempts. |

The initial English run missed Bell’s existing mechanism passage, and the first Portuguese sea-navigation run included an aviation instrument. The review tightened scope and prioritized narrative evidence, then used a celestial-navigation suggestion that supports comparison across settings. Earlier Italian attempts included an adjacent memory technology or lost the IBM drum passage. The final focused handoff provided multiple excerpts per selected record, and structural validation checked model names such as Siemens 2002 separately from dates. Only affected cases were repeated. The ledger includes every dispatch, including rejected drafts and targeted retries.

| Local online ledger | Embeddings | Generations | Settled USD |
| --- | ---: | ---: | ---: |
| Before M4 | 43 | 38 | 0.011299620 |
| Additional M4 | 8 | 15 | 0.008033475 |
| Cumulative | 51 | 53 | 0.019333095 |

No outstanding reservations remained. The remaining cumulative allowance was **US$0.080666905**. The offline collection preparation ledger is separate. Public production AI remained disabled throughout.

The production build, TypeScript, lint, runtime database smoke check, and seven simulated integration tests passed. Chromium verified the catalog and tour on desktop and mobile in both themes with AI disabled. Keyboard jumps, progress through the conclusion, reduced-motion behavior, original excerpts and new-tab links, the optional technical panel, and cache-only language switching were checked. Owner visual acceptance is pending.
