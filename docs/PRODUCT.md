# MuseumLens AI — Product

**Stage 5 · December 5, 2026 · Plan approved by the owner**

MuseumLens AI is a public digital museum of the history of science, discoveries, technology, and inventions. Curiosity leads the visit through photographs, real objects, and editorial tours. When a question calls for interpretation, intelligent discovery shows what the records can explain and which records support that explanation. Through this visitor experience, the project demonstrates frontend development, Next.js, TypeScript, LangChain, and multilingual RAG.

The scope and visual direction consolidate the product decisions and the prototype at baseline commit `0b644843bd84275597e4cafc6fc2b5774b5a0681`. The architecture records approved technical decisions and pending validation. The roadmap organizes delivery so the owner can try complete workflows as soon as they are available. [Architecture](ARCHITECTURE.md) · [Roadmap](ROADMAP.md)

## Identity and navigation

- **Immersive scientific identity.** Keep photography central. Preserve the deep blue, gold, and bronze palette, the Montserrat, Inter, and IBM Plex Mono typography, and the contrast between editorial content and actions. Dark is the default theme. The light theme has its own surfaces, borders, readability treatment, and photo treatment. The browser remembers the preference.
- **Implementation reference.** Use the approved prototype for hierarchy, behavior, and states on desktop and mobile. The five mockups guide the layout of Home, Explore, object detail, the exhibition catalog, and the tour. Visual review covers the dark screens, the object detail page in light mode, the tour outline and progress, and the mobile layout. [Approved prototype](../prototype/README.md) · [Screenshots](../prototype/screenshots/) · [Five mockups](../research/design-references/)
- **Motion.** Use smooth transitions, subtle animations, moderate depth, and restrained gold gradients. Use the layered photo perspective effect at most once per page, where appropriate. Under `prefers-reduced-motion`, keep content, progress, and navigation accessible through immediate scrolling and omit decorative animation.
- **Languages.** English is the default. Italian and Brazilian Portuguese are available on the same screens and in the same states. Use static rectangular flags for the United States, Italy, and Brazil. Keep the desktop selection group and the native mobile selector over the active flag. Give options accessible names, indicate the current selection, and remember the preference. Switching languages keeps the current item and applicable filters. [Approved behavior](../prototype/src/ui.tsx)
- **Visitor controls.** Support keyboard access, visible focus, accessible names, and contrast in both themes. Enlarged photos must close with `Esc` and restore focus. Filters, loading, empty results, and errors must work on narrow screens. The discovery interface shows results and an explanation in the context of the gallery. Technical information is collapsed by default.

## Visitor experience

| Area | Behavior and product criteria |
| --- | --- |
| Home | A photographic introduction, a brief statement of purpose, natural-language search, actionable suggestions, featured objects and exhibitions, and browsing across the eight subject areas. The copy states the focus on science and technology and invites visitors to ask in their own words. Selecting a suggestion opens the same flow as free-form search. |
| Explore | A paginated gallery of browsable objects, free-form search with semantic retrieval, and exact matches for names, models, and identifiers. Filter by subject, institution, period, and cataloged type or object nature. Offer random discovery within active filters, related objects, and an action to turn a discovery into an exhibition. Indicate catalog-only searches and allow adjustments when filters return empty results. |
| Object detail | Show the main photograph, an enlarged view, and verified additional views. Show the title and presentation in the selected language, supported historical and technical context, useful metadata, object nature, institution, credits, and licenses for text and media. Include the original record, related objects, and an external 3D viewer when the resource itself has been verified. |
| Intelligent discovery | Show retrieved objects as museum cards. Add a brief explanation when the intent and evidence justify it, with citations tied to claims and available at the source. Offer refinements for material ambiguities. If the topic is out of scope or evidence is scarce, explain the limitation and keep useful paths for exploration available. Reserve generated text for synthesis that warrants it. |
| Exhibitions | A topic-based catalog of editorial tours and a custom exhibition flow starting from a free-form topic, a suggestion, or a discovery with its filters. A tour has an introduction, sequential steps with photographs and narrative, grounded connections, references, and a progress indicator. A custom tour normally includes four to eight distinct objects. A shorter narrative may use fewer steps when the connection is supported. When evidence cannot support a tour, offer the visual selection or a way to reframe the topic. |
| Institutional pages | About introduces the project and its independence from the institutions. Architecture explains retrieval, grounding, measured AI use, and limits. Privacy explains how queries and preferences are handled, abuse protection, and providers. Sources, Credits, and Licensing covers the collections, adapted materials, attributions, and conditions for reuse. Every page is available in all three languages. |

A record with brief metadata can still be worthwhile for visitors. When a catalog distinguishes an original, replica, model, prototype, or reproduction, preserve the type and its context. When the evidence is inconclusive, use the literal type or a localized indication that the object's nature is undetermined. Industrial names such as “Model 47” and the historical type *patent model* require catalog-specific interpretation. Dates retain their documented role, such as manufacture, patent, or event. [Smithsonian identity and object nature](../research/smithsonian/REPORT.md) · [Normalization across institutions](../research/collection-expansion/REPORT.md)

### Discovery states

| Situation | Result shown |
| --- | --- |
| Browsing, filtering, or a simple request with a sufficient exact match | Catalog results. Show the relevant record, list, or facet and record the strategy actually used. |
| Open-ended query about objects | Semantic results when the service is available, with exact matches identified where relevant. The visitor can open an object record or assemble an exhibition. |
| Historical, technical, or comparative question with evidence | A localized explanation in the Explore experience, with citations close to the claims. Supplementary evidence appears in the references, while the illustrated records remain the destination for the visit. |
| Ambiguous reference, topic outside the collection, or insufficient support | Offer refinements or a localized contextual message. Keep genuinely relevant objects and alternative navigation available. A comparison must identify which object each fact describes. |
| Limit reached, AI disabled, or service unavailable | Keep the catalog, object details, filters, and editorial exhibitions available. Serve valid cached results when available. Explain the temporary interruption in visitor-friendly language and offer conventional search. |

Accurately label results as prepared, cached, generated on demand, or editorial. A compact, expandable technical panel can show the models used, dimensions, strategy and filters, IDs retrieved for each purpose, evidence used, latencies, available token counts, cache information, and the reference validation outcome. A catalog query or reused result shows only the steps performed for that visit. [Retrieval decisions](../research/retrieval-evaluation/PRODUCT-DECISIONS.md)

## Collection and localized presentation

Smithsonian Open Access, particularly NMAH and NASM, and the Deutsches Museum form the core collection. The selection preserves diversity across subjects, institutions, and periods, including distinct series and specimens when they add value. The visitor subject areas are as follows.

1. Astronomy and space exploration.
2. Physics and scientific instruments.
3. Medicine and biology.
4. Communication.
5. Computing and mathematics.
6. Transport and aviation.
7. Navigation and timekeeping.
8. Energy and industry.

A small, representative sample unblocks screen development. The development target is approximately 2,000 illustrated objects. The launch target is approximately 5,000, subject to visual quality, information quality, and rights clearance. Supplementary sources support explanations and tours and are excluded from the count of browsable objects. Curators publish records only when identity, rights, image, and presentation have been verified, preserving the diversity above even if the final count falls below the target. [Selection rules](../research/collection-sizing/selection-rules.json) · [Collection decisions](../research/collection-expansion/PRODUCT-DECISIONS.md) · [Initial manifest](../research/retrieval-evaluation/corpus-manifest.jsonl)

Prepare titles, summaries, essential historical and technical fields, categories, and evidence-based alternative text in all three languages. Preserve proper names, identifiers, credits, and relevant verbatim text. Where appropriate, reuse original English text for the English presentation. Show the language and link to the English and German originals in the references. The full text of supplementary sources remains in the source language. Record licenses and adaptations in the presentation, including translations of CC BY-SA 4.0 material. [Sources and licenses](../research/collection-expansion/sources-and-licenses.json)

## Access and approved limits

Access is public and anonymous. Conventional browsing and editorial exhibitions work independently of the AI budget. Usage limits are configurable. General rate limiting also applies to cached responses.

| Limit | Approved initial value |
| --- | --- |
| Global AI budget | US$5.00 per month and US$0.50 per day |
| Monthly alert | 80%, equivalent to US$4.00 |
| AI-assisted discoveries, including paid embedding-only searches | 10 per visitor per UTC day |
| Personalized exhibitions | 3 per visitor per UTC day |
| Reuse of a valid cached result | No charge against the visitor's individual AI allowance |

Launch scope excludes accounts, invitations, individual or Telegram-based approvals, persistent favorites, personal history, conversation memory, uploads, and a custom 3D renderer. The public budget covers museum operations. Collection preparation and paid evaluation have separate authorizations and spending caps. [Architecture and usage controls](ARCHITECTURE.md#5-usage-controls-and-privacy)
