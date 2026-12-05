# MuseumLens AI — Smithsonian Open Access investigation

**Consulted December 4, 2026, Rome time.** S3 export observed from November 30, 2026. The units investigated were the National Museum of American History (NMAH) and the National Air and Space Museum (NASM).

## Summary

Smithsonian Open Access supports the concept of a digital museum with free-form search and exhibitions based on real objects. The strongest evidence is in **aviation and space exploration**, where photographs and narratives are available together, and in **instrumentation, the history of calculation, communications, and electrification**, where relationships between NMAH objects are documented. A collection of **100,000 objects that simultaneously satisfy relevance, diversity, textual richness, and reusable photography remains a hypothesis**.

- Of the **369 records** analyzed, **130 (35.2%)** have a narrative description, **135 (36.6%)** have at least one explicitly CC0 image, and **1** includes a CC0 digital 3D model. All have a title, catalog identifier, ARK, and CC0 metadata rights field.
- In the general random sample, NASM had **98/100** records with a CC0 image and NMAH had **1/100**. Targeted search found a relevant illustrated set at NMAH. The random sample proportions describe the observed subset.
- **260/369 (70.5%)** have fewer than 40 narrative words, including records with no description. These items can still support visual discovery, filtering, and specific comparisons. A historical explanation would require richer evidence.
- The gallery brings together **27 objects, 27 verified photographs, and links to two 3D models**, with deliberate selection of images and subjects. [Gallery](gallery.html) · [Curation data](curated-objects.json)

## 1. Sources, formats, and access

| Source | Confirmed in this investigation | Most practical use |
| --- | --- | --- |
| [AWS Registry](https://registry.opendata.aws/smithsonian-open-access/) and [EDAN index](https://smithsonian-open-access.s3.us-west-2.amazonaws.com/metadata/edan/index.txt) | Public S3 in `us-west-2` with anonymous listing and GET. Per-unit indexes include [NMAH](https://smithsonian-open-access.s3.us-west-2.amazonaws.com/metadata/edan/nmah/index.txt) and [NASM](https://smithsonian-open-access.s3.us-west-2.amazonaws.com/metadata/edan/nasm/index.txt). The `.txt` files contain one JSON object per line. The bucket also has `images/`, `media/`, and `3d/`. AWS lists weekly updates. | Primary source for batch metadata reads. S3 accepted byte ranges during sampling. |
| [Smithsonian API](https://edan.si.edu/openaccess/apidocs/) | Base URL `https://api.si.edu/openaccess/api/v1.0/`. The `search` endpoint worked with the `api_key=DEMO_KEY` parameter. Documentation covers `content/:id`, `stats`, category search, indexed terms, `start`, `rows` (0 to 1,000), `type`, `row_group`, sorting, and `fqs` filters. A request without a key received a 403. | Targeted search, query counts, and refreshes of specific records. For regular use, [register a key](https://edan.si.edu/openaccess/signup/form). The [api.data.gov manual](https://api.data.gov/docs/developer-manual/) documents limits of 30 requests/hour and 50/day per IP with `DEMO_KEY`, and 1,000/hour by default for regular keys, subject to the service. |
| [Smithsonian/OpenAccess on GitHub](https://github.com/Smithsonian/OpenAccess) | Archived on May 21, 2026. Its README records the migration of the bulk archive to AWS in 2021 and explains partitioning by the two-character hash prefix. | Historical format documentation. |
| [Collections Search Center](https://collections.si.edu/), [Open Access](https://www.si.edu/openaccess), and museum catalogs | Public interfaces for searching and viewing records. Some `si.edu` pages and final ARK destinations served an HTTP 403 verification screen to the local automated client. The indexed official pages, API, S3, ARK resolver, and IDS were accessible. | Browsing and editorial verification. Use source links, with the API or S3 for programmatic collection. |
| [Smithsonian IIIF](https://iiif.si.edu/) and [Voyager](https://smithsonian.github.io/dpo-voyager/explorer/usage/) | IDS delivers images. IIIF provides image information and transformations by URL. Voyager provides viewers for 3D packages, and scenes and meshes were found in S3. | Load appropriately sized photographs and open 3D models where the media itself is cleared for reuse. |

The Developer Tools and FAQ pages still refer to GitHub. Use the active S3 export for bulk collection. The listing showed **256 nonempty shards and 2.510 GB** of JSONL for NMAH and **256 shards, 251 nonempty, and 11.626 MB** for NASM. Sizes exclude indexes and use decimal units. Both sets were published on November 30, 2026. [Developer Tools](https://www.si.edu/openaccess/devtools) · [FAQ](https://www.si.edu/openaccess/faq) · [AWS Registry](https://registry.opendata.aws/smithsonian-open-access/) · [Official index](https://smithsonian-open-access.s3.us-west-2.amazonaws.com/metadata/edan/index.txt)

### Record identity and structure

- `id` identifies the EDAN row, and `url` is a logical reference such as `edanmdm:nmah_1096762`. `content.descriptiveNonRepeating.record_ID` is the catalog identifier, such as `nmah_1096762` or `nasm_A19610048000`. Catalog, inventory, and accession numbers are separately labeled in `freetext.identifier[]`. An accession number can correspond to several items.
- `descriptiveNonRepeating.guid` contains the resolvable ARK, suitable for citing the original record. `record_link` also appears in NASM and repeats the ARK in the observed cases. The resolver was checked by following redirects for four examples. The gallery uses the HTTPS form of the supplied ARK for external links.
- `freetext` stores label–content pairs, `indexedStructured` stores facets, and `descriptiveNonRepeating` contains title, source, rights, and media. Fields, label capitalization, and granularity vary by unit. `hash`, `docSignature`, update dates, and shard location help trace snapshots. [EDAN](https://edan.si.edu/openaccess/docs/) · [API documentation](https://edan.si.edu/openaccess/apidocs/)

For a large collection, the most practical approach is to **selectively read the official JSONL from relevant units**, filter by type, subcollection, terms, and relevance, and count eligible objects by family before downloading media. S3 avoids relevance-based pagination and API limits. The API complements batch collection with targeted searches and counts using `unit_code`, `object_type`, `topic`, and free-form terms. The `media_usage:CC0` search helps locate candidates. Verify the rights of each media item in the response. For example, `online_media_type:Images` matched `nmah_556223`, but that item's Open Access response exposed no media. Retaining the ARK, `record_ID`, date role, and license evidence makes it possible to reproduce decisions on a new snapshot. [API](https://edan.si.edu/openaccess/apidocs/) · [S3 index](https://smithsonian-open-access.s3.us-west-2.amazonaws.com/metadata/edan/index.txt)

## 2. Sampling method

The script used seed **42567**. For NMAH, it selected 20 shards without replacement and read a randomly positioned 512 KiB window in each, discarding truncated lines. For NASM, it read 48 entire nonempty shards, also sampled without replacement. This yielded **5,397** NMAH and **212** NASM candidates of type `edanmdm`, with **12,864,831 bytes** of JSONL transferred. The manifest records each shard's range, size, ETag, and modification date. Each record retains its original JSON, source, byte offset, and stratum. [Sample manifest](sample-records.json)

1. **General, 200 records.** Randomly selected 100 per unit without requiring a photo, media license, subject, or description.
2. **Thematic, 169 additional records.** Searched English phrases across titles, types, and cataloged subjects. Selected up to 26 records per subject, alternating museums where candidates were available. Subjects with fewer candidates had priority during assignment, and each record entered the sample only once. Multiple matches remain recorded. Image and text quality filters were not applied.
3. **Visual curation.** Manually selected from S3 records and API search results with `media_usage:CC0`. Additional API objects are stored with the query and the original passages supporting their selection. [Curated objects](curated-objects.json)

The strata balance the investigation and have different weights from those of the collection. Byte windows may exclude very long NMAH lines more often. The thematic sample measures what the lexical search found in the shards, with gaps in synonym coverage, overlaps, and false positives. The Holtz electrostatic machine fell under computing because of the mathematics facet, and the GPS prototype fell under space. Category counts help test selection and carry no census weight. [Script](explore.py) · [Records](sample-records.json)

| Assigned subject | NMAH | NASM | Total | With narrative | With ≥120 words | With CC0 photo |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Astronomy and space exploration | 5 | 7 | 12 | 9 | 4 | 6 |
| Physics and scientific instruments | 8 | 1 | 9 | 6 | 3 | 1 |
| Medicine and biology | 26 | 0 | 26 | 7 | 1 | 0 |
| Communication | 26 | 0 | 26 | 10 | 7 | 1 |
| Computing and mathematics | 25 | 1 | 26 | 22 | 9 | 1 |
| Transport and aviation | 13 | 13 | 26 | 16 | 13 | 14 |
| Navigation and timekeeping | 13 | 13 | 26 | 5 | 1 | 13 |
| Energy and industry | 18 | 0 | 18 | 4 | 3 | 0 |
| **Thematic** | **134** | **35** | **169** | **79** | **41** | **36** |

## 3. Text quality and metadata

### Narrative and available evidence

The count uses descriptive, historical, and purpose notes identified by labels such as `Description (Brief)`, `Summary`, and `Long Description`. It excludes exhibition locations, crowdsourcing calls, and physical descriptions. Exact duplicate paragraphs are removed within each record. The 40- and 120-word thresholds serve as screening indicators. Qualitative classification requires reading the content.

| Stratum | Records | Narrative present | Missing or <40 words | ≥120 words | Median and mean among described records |
| --- | ---: | ---: | ---: | ---: | ---: |
| General NMAH | 100 | 15 | 90 | 3 | 61 / 77.27 |
| General NASM | 100 | 36 | 66 | 25 | 150 / 444.92 |
| Thematic NMAH | 134 | 60 | 86 | 26 | 100.5 / 152.82 |
| Thematic NASM | 35 | 19 | 18 | 15 | 729 / 735.74 |
| **All** | **369** | **130** | **260** | **69** | **129 / 310.18** |

Among the 130 described records, lengths ranged from **8 to 1,952 words**, with p25 of 59, p75 of 322, and p90 of 869. Including records without narrative drops the median to **zero** and the mean to **109.28**. Detailed physical descriptions can help compare materials or form even when narrative is absent. Long texts sometimes repeat topics between the summary and long description.

- **High.** The Wright Flyer has a date, research context, technical description, restoration history, and information on component use. The record for the second Berkeley cyclotron control console has 1,274 narrative words on use, components, and construction. The year 1944 appears only in the note. [Wright Flyer, `nasm_A19610048000`](https://n2t.net/ark:/65665/nv9aa91e7c2-85b2-4904-aff0-d990694b6f1d) · [Cyclotron, `nmah_700148`](https://n2t.net/ark:/65665/ng49ca746b2-7118-704b-e053-15f76fa0b4fa)
- **Medium.** The Western Union single-current relay has 69 words and explains retransmission of weakened pulses. It supports an answer about how a relay helps extend telegraph range. The record leaves open when this specimen was made or installed. [Relay, `nmah_890853`](https://n2t.net/ark:/65665/ng49ca746a7-1f4d-704b-e053-15f76fa0b4fa)
- **Low for explanations.** Flap-position indicator `nasm_A19602834000` has manufacturer, materials, dimensions, and seven images, with no narrative or date. A specimen titled *certified proof* has identifiers, but its generic title and lack of narrative provide little basis for a historical answer. [Indicator, `nasm_A19602834000`](https://n2t.net/ark:/65665/nv98da64ca0-4aee-4624-bf57-0535f2574364) · [Proof, `nmah_1687222`](https://n2t.net/ark:/65665/ng49ca746af-c4ee-704b-e053-15f76fa0b4fa)

The sample contained **369 distinct catalog IDs**, **17 repeated normalized-title groups** involving **61 records**, and no exact duplicates of the pair of normalized title and nonempty narrative. Closely related series have distinct inventory identifiers, such as 20 *certified proof* records and four titled *Voltmeter / Ammeter, German*. Comparing inventory identifiers and series before grouping or exclusion preserves distinct objects. The algorithm excludes semantic similarity and paraphrase detection. Curation also found the same group photo on the Salk syringe and vaccine records, an example of a many-to-many relationship. [Proof `nmah_1544641`](https://n2t.net/ark:/65665/ng49ca746b0-3b20-704b-e053-15f76fa0b4fa) · [Voltmeter `nasm_A19602791000`](https://n2t.net/ark:/65665/nv94a28770d-c307-4766-a061-66ef747767ac) · [Syringe and vaccine](curated-objects.json)

A title-and-type heuristic flagged **26 records with indications of a physical model**, **1 explicit replica**, and no explicit reproductions. This is lexical screening. *Model 47* is an industrial designation, and a *patent model* is a historical patent artifact. Thermometer `nmah_1184009` is a modern replica of a 17th-century Florentine instrument. Hubble `nasm_A19830233000` is a 1:5 physical model of the support module. Tubes `nmah_1287485` were made after ENIAC was decommissioned and are for display. These distinctions affect what can be claimed about use, date, and originality. [Thermometer](https://n2t.net/ark:/65665/ng49ca746aa-423e-704b-e053-15f76fa0b4fa) · [Hubble model](https://n2t.net/ark:/65665/nv934b60e0f-1aa6-4246-96ac-cec566f3a069) · [ENIAC tubes](https://n2t.net/ark:/65665/ng49ca746ab-aaac-704b-e053-15f76fa0b4fa)

### Fields that can support discovery

The counts indicate presence before checking correctness or normalizing values. Each general-sample column has a denominator of 100, and the total column has a denominator of 369.

| Field or signal | General NMAH | General NASM | Total | Potential and cautions |
| --- | ---: | ---: | ---: | --- |
| `id`, `record_ID`, title, and ARK, each | 100 | 100 | 369 | References, identity-based deduplication, and citation. Titles can be generic or contain HTML. |
| Date in `freetext.date` or `indexedStructured.date` | 49 | 35 | 166 | Timelines with ranges, approximations, and date roles. `nmah_1167177` says mid-19th century in text and has the `1900s` facet. |
| Person or institution in `name` | 54 | 85 | 234 | Comparison by agent with the role preserved. |
| Name labeled with a manufacturing, invention, or related role | 35 | 85 | 209 | Relate makers, inventors, and workshops. The heuristic includes nearby roles and does not check name authority. |
| Textual place / coordinates | 39 / 36 | 99 / 0 | 213 / 76 | Supports origin and use filters where the label permits. Coordinates may point to a country's center. |
| Detectable material in `physicalDescription` | 47 | 96 | 237 | Material and tooling for comparison. The rule uses recognizable labels or qualifiers. NASM often provides a textual list. |
| Object type | 100 | 100 | 369 | Filter with variant mapping and distinctions among objects, components, and documentary holdings. |
| Subject or keyword in `topic` | 38 | 32 | 160 | Faceted search and initial relationships, with different vocabularies across units. |
| Discipline signal in `topic` | 0 | 12 | 49 | Rule limited to English terms such as physics, astronomy, engineering, and medicine. The sample has no common normalized discipline. |
| Collection, group, or location in `setName` | 99 | 100 | 368 | Discovery by subcollection, subject, or exhibition. Labels are needed to distinguish the roles. |
| Credit in `creditLine` | 40 | 94 | 242 | Identifies donor, transfer, or credit where described. The reviewed notes, names, and credits had no explicit provenance label. Chain of custody may appear in the narrative. |
| `record_link` in addition to the ARK | 0 | 100 | 135 | Shortcut when supplied. ARKs have broader coverage. |

## 4. Images, 3D, and rights

| Group | With images | With CC0 images | With ≥2 CC0 images | With CC0 3D |
| --- | ---: | ---: | ---: | ---: |
| General NMAH | 1/100 | 1/100 | 0 | 0 |
| General NASM | 98/100 | 98/100 | 97 | 0 |
| Thematic NMAH | 2/134 | 2/134 | 1 | 0 |
| Thematic NASM | 34/35 | 34/35 | 33 | 1 |
| **Total** | **135/369** | **135/369** | **131/369** | **1/369** |

The image count requires an `Images` item with a content or thumbnail URL. There are **983 image references with distinct IDs**, all explicitly CC0. The 135 illustrated records also have image resources with declared variants such as thumbnails, screen size, and high-resolution JPEG or TIFF where available. This coverage measures what the Open Access export delivered. Missing media can reflect restrictions, lack of digitization, or differences in publication. The archive, public catalog, and search index expose different surfaces. [FAQ](https://www.si.edu/openaccess/faq) · [Developer Tools](https://www.si.edu/openaccess/devtools)

| Layer | Field and practical decision |
| --- | --- |
| Record metadata | `content.descriptiveNonRepeating.metadata_usage.access` was `CC0` in 369/369 records. The field applies to the record's text and data. |
| Photograph or other media | Check `type`, `usage.access`, and the media identifier in `descriptiveNonRepeating.online_media.media[]`. `content`, `thumbnail`, `idsId`, `guid`, and `resources[]` give access to the file and variants. Require `CC0` on the specific media item for automated publication. Review missing rights or usage conditions. |
| Digital 3D model | The observed media type was `3d_voyager`, with a package `id`, its own `usage.access`, viewer in `content`, and files in `resources[]`. An open photo, a physical model, or the object's rights label does not establish rights to the digital mesh. |

The Smithsonian permits CC0 reuse, including commercial reuse, within the scope of copyright. The FAQ recommends credit and a link. The terms address third-party rights, trademarks, privacy, and assets with usage conditions separately. The gallery identifies external links in text and attributes photos to the institution through the record and museum. [FAQ](https://www.si.edu/openaccess/faq) · [Terms of use](https://www.si.edu/termsofuse)

### Direct access and visual inspection

All **27 URLs** in the gallery responded with **HTTP 200**, decodable JPEGs, and CORS `*` on a request with an external origin. IDS derivatives use `deliveryService?id=…&max=640`. The chosen photos totaled **1,005,450 bytes**, with **18,122 to 73,900 bytes** per image. For two items, `max=150` and `max=1200` returned different dimensions while preserving aspect ratio. An IIIF `info.json` responded over HTTPS and identified the image service. IDS returned `Cache-Control: max-age=3600` for the sizing examples. [Wright Flyer IDS](https://ids.si.edu/ids/deliveryService?id=NASM-NASM2022-00100A-000001&max=640) · [IIIF example](https://ids.si.edu/ids/iiif/NASM-SI-2005-35237/info.json) · [IIIF documentation](https://iiif.si.edu/)

Inspecting **36 candidate views** allowed the selection of legible compositions and a mix of light backgrounds, dark backgrounds, and exhibition photos. A second inspection of **10 images from the general stratum** at 260 px, the only available NMAH image and nine randomly selected NASM images, found good views of aircraft and instruments, inventory photos with excessive background and small dials, and one exhibition photo with uneven lighting. The gallery's neutral background and uncropped images preserve the contours of long or vertical objects.

Direct embedding of CC0 JPEGs is **technically viable in the verified cases**. The consulted sources allow reuse of CC0 assets and text links, with no published guarantee of availability, performance, IDS quota, or hotlinking at scale. A public application can combine permanent source links, resized images, and the option to store selected CC0 copies with their identifiers and license if host availability becomes an issue. [FAQ](https://www.si.edu/openaccess/faq) · [Terms](https://www.si.edu/termsofuse)

The **Wright Flyer** has CC0 package `d8c62e5e-4ebc-11ea-b77f-2e728ce88125` in its NASM record. The **Morse-Vail key** has CC0 package `ed99f44d-3c60-4111-b666-e2908e1b64ef` in the API record and appears among the Open Access 3D highlights. The key's 3D portal combines a generic terms-of-use header with text declaring the file public domain. The package's EDAN field is the specific evidence retained. Both viewers responded with 200, and the lightweight GLBs responded with 206 for the first 12 bytes, with a `glTF` signature and declared sizes of **630,156** and **1,344,184 bytes**, respectively. The gallery only links out to the models. The packages may also contain glTF, OBJ, USDZ, textures, and Voyager scenes in different sizes and formats. [Wright Flyer at NASM](https://airandspace.si.edu/collection-objects/1903-wrightflyer/nasm_A19610048000) · [Morse-Vail in the 3D portal](https://3d.si.edu/object/3d/ed99f44d-3c60-4111-b666-e2908e1b64ef) · [Open Access 3D highlights](https://www.si.edu/spotlight/openaccesshighlights)

## 5. Embedding text and initial costs

The script concatenates titles, types, dates, people and institutions with their roles, places, subjects, recognized materials, and original narrative. It adds short labels, removes HTML, normalizes whitespace, and removes repeated values within each section. Identifiers, URLs, rights, dimensions, credits, and exhibition data are left out of the count. The numbers are local token counts using `tiktoken 0.14.0` and `cl100k_base`, the encoding OpenAI specifies for generation 3 embeddings. Records were counted once in their original language, predominantly English. [Embedding guide](https://developers.openai.com/api/docs/guides/embeddings)

| Group | Mean | Median | Min | P25 | P75 | P90 | Max |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| General NMAH | 63.32 | 38 | 10 | 27 | 60 | 140 | 361 |
| General NASM | 278.98 | 71.5 | 36 | 56 | 220 | 943 | 2,427 |
| Thematic NMAH | 143.26 | 62.5 | 8 | 33 | 170 | 282 | 1,773 |
| Thematic NASM | 600.94 | 88 | 41 | 66 | 930 | 1,285 | 2,552 |
| Thematic total | 238.05 | 69 | 8 | 41 | 232 | 623 | 2,552 |
| **Full sample** | **201.79** | **62** | **8** | **40** | **160** | **391** | **2,552** |

Both models were still available in the documentation consulted. Standard input prices per million tokens were **US$0.02** for `text-embedding-3-small` and **US$0.13** for `text-embedding-3-large`. The scenario below reproduces the observed thematic mean of `40,230 / 169` tokens per object. Costs are in USD for one pass. [API pricing](https://developers.openai.com/api/docs/pricing) · [Small model](https://developers.openai.com/api/docs/models/text-embedding-3-small) · [Large model](https://developers.openai.com/api/docs/models/text-embedding-3-large)

| Objects | Estimated tokens | Small | Large |
| ---: | ---: | ---: | ---: |
| 10,000 | 2,380,473 | US$0.05 | US$0.31 |
| 50,000 | 11,902,367 | US$0.24 | US$1.55 |
| 100,000 | 23,804,734 | US$0.48 | US$3.09 |

As a sensitivity analysis, 100,000 objects with the general NMAH text profile produce **6.33 million tokens**, roughly **US$0.13 / US$0.82**. The general NASM profile produces **27.90 million**, roughly **US$0.56 / US$3.63**. Selection favoring long narratives may exceed these scenarios. User queries, multilingual texts, overlapping splits, reprocessing, storage, and answer generation incur separate costs. Multilingual retrieval from Portuguese or Italian queries over English records still requires evaluation. This investigation performed local tokenization only.

## 6. Eight experiences supported by real records

The examples use the random and thematic samples and supplementary curated objects. Semantic search can retrieve candidates from natural-language queries. Filters and deterministic code can order timelines, display measurements, group series, and assemble thematic lists when metadata is consistent. Synthesizing explanations or an exhibition that makes claims across objects benefits from RAG with citable passages and explicit gaps. [Random and thematic samples](sample-records.json) · [Curated objects](curated-objects.json)

| Example query | Verifiable objects and information | Supported relationships and limits | Capabilities needed |
| --- | --- | --- | --- |
| **What instruments were made to observe the sky from the ground and from space?** | The Cutts telescope has an achromatic objective and an eyepiece identified as astronomical. The solar spectrograph was developed after the war to fly on a rocket. The Hubble model represents the support module, including the aperture door and solar panels. [Telescope `nmah_1167177`](https://n2t.net/ark:/65665/ng49ca746aa-010d-704b-e053-15f76fa0b4fa) · [Spectrograph `nmah_1817477`](https://n2t.net/ark:/65665/ng49ca746b2-7604-704b-e053-15f76fa0b4fa) · [Hubble `nasm_A19830233000`](https://n2t.net/ark:/65665/nv934b60e0f-1aa6-4246-96ac-cec566f3a069) | The records document three observational approaches. The Hubble record is for a model, and the spectrograph was designed for flight. Technical lineage or proof that this specimen flew would require another source. | Search for discovery. RAG to explain differences with evidence. |
| **How did pocket and bench microscopes change between the 18th and 19th centuries?** | The 1730–1760 pocket microscope has a screw mechanism, case, lenses, and slides. The early 19th-century monocular compound microscope has rack-and-pinion focusing, a stage, and a mirror. The 1829 Lerebours has sliding focus and a three-legged base. [Pocket `nmah_994345`](https://n2t.net/ark:/65665/ng49ca746ab-142a-704b-e053-15f76fa0b4fa) · [Monocular `nmah_1350392`](https://n2t.net/ark:/65665/ng49ca746ac-b018-704b-e053-15f76fa0b4fa) · [Lerebours `nmah_728052`](https://n2t.net/ark:/65665/ng49ca746a5-79a7-704b-e053-15f76fa0b4fa) | Form, portability, focus, and support are comparable. The objects' chronology does not establish when each design became predominant. The record qualifies the attribution of the invention to Wilson. | Dates and filters for the tour. RAG for comparing mechanisms. |
| **What did electricity make possible between the telegraph and the telephone?** | The Morse-Vail key generated coded signals on a line. The relay retransmitted weakened pulses from a local source. Bell's experimental telephone had an electromagnet and was associated with a telegraphy patent. [Key `nmah_1096762`](https://n2t.net/ark:/65665/ng49ca746a9-46b1-704b-e053-15f76fa0b4fa) · [Relay `nmah_890853`](https://n2t.net/ark:/65665/ng49ca746a7-1f4d-704b-e053-15f76fa0b4fa) · [Bell `nmah_689864`](https://n2t.net/ark:/65665/ng49ca746a5-1e5f-704b-e053-15f76fa0b4fa) | The collection supports comparing how electricity encoded and repeated signals and transmitted acoustic signals. Historical links to specific discoveries in electromagnetism would require publications or other records. | Semantic search for candidates. RAG to explain each object's role. |
| **How did navigators estimate position before GPS?** | The Bond chronometer supports longitude determination by time. Reeder's solar compass combines magnetic and solar references. The B-3 relied on visual references and derives from Gatty drift meters. The Garmin GPS 155 is a 1994 prototype with a short record. [Bond `nmah_856140`](https://n2t.net/ark:/65665/ng49ca746ab-9498-704b-e053-15f76fa0b4fa) · [Reeder `nmah_1167860`](https://n2t.net/ark:/65665/ng49ca746aa-16ec-704b-e053-15f76fa0b4fa) · [B-3 `nasm_A19500075025`](https://n2t.net/ark:/65665/nv99f4db6f0-3c86-4bde-9642-0d559c7de13d) · [Garmin `nasm_A19950010000`](https://n2t.net/ark:/65665/nv99b5eb5cf-4d5b-4cec-8656-38ac40942b67) | The objects illustrate methods in different environments. The B-3 has no cataloged date, and explaining how GPS works requires another source. | Filters for environment and period. RAG to synthesize documented methods. |
| **Which objects tell the story of the first polio vaccine tests?** | The Mahoney sample record describes the 1952 research phase. The syringe is identified as the one Jonas Salk used in tests. [Sample `nmah_874829`](https://n2t.net/ark:/65665/ng49ca746ac-02f3-704b-e053-15f76fa0b4fa) · [Syringe `nmah_734498`](https://n2t.net/ark:/65665/ng49ca746a5-866b-704b-e053-15f76fa0b4fa) | Both records identify the same researcher and phase of research. The precise object used on a particular occasion, clinical evaluation, and the later history of vaccination require additional sources. | Group by person and subject. RAG for a sourced historical narrative. |
| **Build an exhibition from the slide rule to electronic computing.** | The Fuller has discs and scales for calendars and calculation. The Thomas arithmometer uses a stepped drum. The Monroe LA 200 is electric and retains a calculating mechanism. The display tubes fit ENIAC but date to after its operation. [Fuller `nmah_1127592`](https://n2t.net/ark:/65665/ng49ca746aa-a800-704b-e053-15f76fa0b4fa) · [Thomas `nmah_690692`](https://n2t.net/ark:/65665/ng49ca746a5-0dd5-704b-e053-15f76fa0b4fa) · [Monroe `nmah_690576`](https://n2t.net/ark:/65665/ng49ca746a5-0ccb-704b-e053-15f76fa0b4fa) · [Tubes `nmah_1287485`](https://n2t.net/ark:/65665/ng49ca746ab-aaac-704b-e053-15f76fa0b4fa) | The records support comparing scale-based calculation, arithmetic mechanisms, and vacuum tubes in computers. Documenting ENIAC's architecture requires a record for the machine or a technical source. | Ordering and curation for the list. RAG for cited exhibition text. |
| **How does a lamp demonstrated in a laboratory relate to electricity generation?** | The Edison lamp record describes the 1879 demonstration. The Type Z dynamo's capacity is stated in number of lamps, and its record associates it with the lighting system. The Seeley dynamo documents another direct-current solution. [Lamp `nmah_704361`](https://n2t.net/ark:/65665/ng49ca746a5-3705-704b-e053-15f76fa0b4fa) · [Type Z dynamo `nmah_1287625`](https://n2t.net/ark:/65665/ng49ca746ab-ac45-704b-e053-15f76fa0b4fa) · [Seeley `nmah_709444`](https://n2t.net/ark:/65665/ng49ca746ac-138b-704b-e053-15f76fa0b4fa) | The text connects lighting demand and generation. The records do not document use of this Type Z specimen in the 1879 demonstration or collaboration between Edison and Seeley. | Link by person, components, and search. RAG to explain the system with qualifications about the specimens. |
| **Which aeronautical engineering solutions were abandoned or replaced?** | The Bell Model 30 record describes an abandoned control layout and the transition to the Model 47. The Curtiss Challenger record documents replacements by owners because of vibration. [Bell `nasm_A19650240000`](https://n2t.net/ark:/65665/nv945f0c72c-4599-4edd-9737-deae08e8385b) · [Curtiss `nasm_A19490008000`](https://n2t.net/ark:/65665/nv9a85efef3-ff17-4a45-891e-f3ba420f7893) | These are two documented cases of replacement at different scales. Frequency, industry adoption, and general causes would require a larger series and more sources. | Text and semantic search to retrieve cases. RAG to compare the documented causes. |

## 7. Feasibility at scale and recommended decision

### Confirmed facts

- The Open Access portal announces **more than 5.2 million digital 2D and 3D items** across the institution. NMAH reports **more than 1.7 million physical objects**, and the NASM history page reports **more than 78,000**. These figures measure different populations from the index and thematic selection. [Open Access](https://www.si.edu/openaccess) · [NMAH collection](https://www.americanhistory.si.edu/collections) · [NASM history](https://airandspace.si.edu/about/history)
- The API queries `q=unit_code:NMAH` and `q=unit_code:NASM` returned **1,318,806** and **1,012** records, respectively, in the default object group. Adding `online_media_type:Images` returned **707,978** and **996** matches. Because some matches have no media in Open Access JSON, these are index counts. The targeted NMAH search of **22 terms** with `media_usage:CC0` returned **2,617** records. Among 160 records returned for review, the search yielded **450 CC0 image references and three CC0 3D references**. There were off-topic results and a predominance of sewing machine models early in the responses. The exact query is in the curation JSON. [Curation JSON](curated-objects.json) · [Official API](https://edan.si.edu/openaccess/apidocs/)
- In absolute counts, the thematic sample had more records with narratives in computing and mathematics, and more open photographs in transport and aviation, navigation, and space. NASM navigation photos often show panels and indicators with little context. Targeted API search confirmed good NMAH images for optics, historical medicine, communications, calculation, and electrification. [Sample](sample-records.json) · [Curation](curated-objects.json)

### Preliminary assessment

**Raw volume.** NMAH has room for screening a large collection. The observed NASM Open Access feed is small relative to 100,000, and it serves as an illustrated thematic core, especially for aviation and space. **Relevant volume.** The research confirms material for a diverse thematic collection and leaves the count passing a broader filter unquantified. **Relevant, well-described volume with CC0 photos.** Leave the target of 100,000 open. Increasing the volume of a single type can fill the count quickly and make browsing repetitive.

Prioritize well-identified objects and physical representations with an ARK and a demonstrable function, period, historical context, or relationship. For sets meant to be visually featured, require item-specific CC0 media and legibility. Brief records can add value when they complete a series, when the photo reveals a comparable feature, or when another record explains the context. Group closely related items by series, type, manufacturer, and period. Use inventory identifiers, text similarity, and image IDs to review duplicates. Distinguish objects, components, patent models, prototypes, replicas, reproductions, and collection images. Exclude thematic noise and prevent variants of one model, stamps, graphic proofs, or patent attachments from dominating the collection.

Independent facets for **function**, **discipline**, **period**, **manufacturer**, and **object nature** improve category precision. Explore subthemes such as observing the sky, space missions, propulsion, flight instrumentation, analog and digital calculation, signal recording and transmission, and energy generation and use. These distinctions avoid forcing an aviation GPS or a telecommunications slide rule into a single subject.

Selective expansion offers the greatest benefit. The **National Museum of Natural History** can extend natural sciences coverage with meteorites, fossils, and specimens linked to discoveries. The **National Postal Museum** has objects from postal operations and infrastructure that support the history of communication. The **Dibner Library** at Smithsonian Libraries and Archives offers historical books and manuscripts as contextual sources. These are hypotheses about complementary coverage, with rights and coverage still unquantified in this study. [Smithsonian collections](https://www.si.edu/newsdesk/factsheets/smithsonian-collections) · [National Postal Museum](https://postalmuseum.si.edu/collections/) · [Dibner guide](https://library.si.edu/research/history-science-technology)

**Recommendation.** Proceed with the concept and let selection determine scale. The most promising groups are NASM aviation and space exploration, alongside NMAH optics and measurement, calculation, telecommunications, and electrification objects. The main risk is treating catalog size as a measure of verifiable explanations and open media. Minimal data can support discovery and comparison, while richer texts support the stories. To validate scale in a follow-up investigation, count the intersection of relevance, diversity, textual sufficiency, and licensing by theme and unit, manually checking false positives and dominant series.

## 8. Files and reproduction

- The S3 manifest and the 369 raw records used in the calculations. [sample-records.json](sample-records.json)
- The 27 objects with the original description for verification, rationale, source, date with context, and media and license evidence. [curated-objects.json](curated-objects.json)
- Static HTML with remote images, titles, dates, subjects, and links. Open it as a local file and use network access to load images and follow sources. [gallery.html](gallery.html)
- Bounded sampling, provenance, text analysis, and counts of media and tokens. Analysis requires Python 3 and `tiktoken==0.14.0`. The tokenizer's first initialization may download its public vocabulary. [explore.py](explore.py)

Collection and analysis ran separately. Final verification checked JSON integrity, unique IDs, stratum totals, and correspondence between the 27 images and gallery links and the curation data. Analysis reads the local snapshot. Collection queries the snapshot currently published on AWS and can return different objects when the shards are updated.

```bash
python3 research/smithsonian/explore.py --sample-only --out /tmp/smithsonian-sample.json
python3 research/smithsonian/explore.py --analyze-only
```
