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

Saved visits use an opaque, release-bound identifier. Successful narratives are available for seven days, and validated insufficient-evidence or out-of-scope responses for one day. The locale switch first looks for a saved narrative in the requested language. When one is unavailable, the visitor sees the same objects in the same order with localized labels and can explicitly request generation using the saved original excerpts. Switching alone makes no paid request. Local paid calls use the loopback development guard. M5 adds a separate public scope for creation and explicit generation in another language. Valid saved visits remain usable when new paid calls are paused. [Public access and owner controls](DISCOVERY.md#public-ai-access-and-owner-controls)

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

| Initial pilot ledger | Embeddings | Generations | Settled USD |
| --- | ---: | ---: | ---: |
| Before M4 | 43 | 38 | 0.011299620 |
| Additional M4 | 8 | 15 | 0.008033475 |
| Cumulative at the end of the initial pilot | 51 | 53 | 0.019333095 |

No outstanding reservations remained. The remaining cumulative allowance was **US$0.080666905**. The offline collection preparation ledger is separate. Public production AI remained disabled throughout.

The production build, TypeScript, lint, runtime database smoke check, and seven simulated integration tests passed. Chromium verified the catalog and tour on desktop and mobile in both themes with AI disabled. Keyboard jumps, progress through the conclusion, reduced-motion behavior, original excerpts and new-tab links, the optional technical panel, and cache-only language switching were checked.

## Owner-approved refinements

The owner approved M4 in full, including the five-panel perspective artwork, the shared stage connections, and the corrected personalized astronomy exhibition. Editorial and personalized stage connections use a localized label, a linked-ring icon, a fine gold line, and expandable sources.

The December 6, 2026 investigation matched the reported Brazilian Portuguese astronomy request to its HMAC-keyed ledger entries. The owner run retrieved 12 illustrated objects, spent 2,212 input and 1,560 output tokens on generation, and left a reusable query vector. The rejected draft was never retained, so its specific validation error cannot be recovered. The reconstructed prompt offered ten selectable objects, but the context budget left excerpts for eight of them. A single failed check could also discard the whole draft under the previous validator.

The generation schema offers only objects with evidence in the final prompt. When part of a draft fails validation, recovery can retain the longest continuous sequence of at least two valid stops with supported connections between them. The recovered visit uses neutral framing and cites only the retained claims and links. If no such sequence survives, the visitor gets a localized explanation and any relevant illustrated results. The prompt asks for direct curatorial language and distinguishes documented dates, contextual comparisons, and historical relationships. Previously validated compatible results retain their saved visit links and remain reusable until they expire.

The targeted retry of “A evolução dos instrumentos utilizados para observar o universo” reused the embedding, passed structural checks, and produced four stops called “Do céu medido ao ultravioleta”. Its exhibited objects are Hartman's astrolabe, Fraunhofer's heliometer, a late seventeenth-century equatorial telescope mount, and a module of the Hopkins Ultraviolet Telescope. Human review checked chronology, specimen identity, and connections against the original English and German excerpts. The tour compares observing methods across periods.

| Shared online ledger | USD |
| --- | ---: |
| Settled before the refinement, including owner queries | 0.022974050 |
| One astronomy generation, with embedding reuse | 0.000644925 |
| Cumulative settled | 0.023618975 |
| Available under the US$0.10 ceiling | 0.076381025 |

There are no pending reservations. Focused checks covered the two themes and viewport sizes, expandable sources, successful and legacy cache reuse, a recoverable broken link, rejection of invented IDs and unsupported dates, and the prior manufacturing-cost case with insufficient evidence.

## Known limitations

The active collection and the excerpts that fit the prompt define the scope of a personalized visit. Some topics support a shorter visit or an illustrated selection only. Structural validation checks references and date tokens, while factual interpretation still requires reading the cited passages. Rejected drafts are discarded, so historical ledger entries may show cost and token usage without identifying the failed check. Personalized generation is available locally under the shared development ceiling when authorized. Public activation remains in M7.
