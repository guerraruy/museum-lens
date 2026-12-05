# MuseumLens AI — Collection sizing and selection

Investigation conducted on December 5, 2026. The snapshot for both units was published on November 30, 2026.

The full census found **114,722 potentially relevant records** among **1,319,832 unique records**. Of these, **2,679** pass visual screening tier A, **1,892** have both a CC0 photo and tier B textual evidence, and **677** are priority tier C candidates. Another **24,040 tier B records** can serve as supplementary sources without photos.

The recommended public collection starts with **around 1,000 illustrated objects** and expands selectively to **1,500–1,800**. The snapshot supports 5,000, 10,000, and 25,000 only as a mixed collection that includes sources without photos. It supports neither 5,000 illustrated displays nor 50,000 or 100,000 records that meet this investigation's criteria. Approximately 68% of thematic candidates have no narrative, and only 2.45% have CC0 illustrative media.

## Source and full processing

The Smithsonian public S3 listing has 256 metadata files per unit. NMAH had 2,510,188,041 bytes and NASM had 11,625,695 bytes. Five NASM files were empty. The total of 2,521,813,736 bytes (2.522 decimal GB) excludes indexes, the listing, and auxiliary responses. The listing shows the same size as the initial investigation. Each shard was checked against the snapshot ETag for size and MD5. The script validated every nonempty line as JSON and checked each unit code. [AWS Registry](https://registry.opendata.aws/smithsonian-open-access/) · [Smithsonian index](https://smithsonian-open-access.s3.us-west-2.amazonaws.com/metadata/edan/index.txt)

Before collection, the plan reserved approximately 4 GB of disk for the files, SQLite, and the candidate projection. Estimated census memory was up to a few hundred MB, with four workers, up to eight shards per batch, files no larger than 10,200,027 bytes, and a 32 MiB SQLite cache in the main process. Memory use depends on expanded objects and serialization, and summarization keeps the projection of A/B records in memory to rank the scenarios. The preflight check found 101 GiB free. Anonymous collection used up to ten concurrent transfers and cached the files. Each shard was processed line by line and committed in a SQLite transaction. The census took about five minutes in this run. The working cache occupied approximately 3.5 GB including raw data and intermediate results. The cache allows transfer and processing to resume by shard. If a local file fails size or MD5 validation, discard only that shard's copy and rerun collection before resuming analysis. Later processing reads local results and can be repeated without fetching the snapshot again.

Deduplication uses the unit and case-normalized `record_ID`, with fallbacks for records lacking a native ID. The batch also compared normalized ARKs across different records and retained the S3 locator with byte offset. The count represents catalog records, which sometimes describe a set of physical items. Subject totals are multilabel. Records without subjects count toward the raw denominators for each museum, so a thematic row's denominator includes only classified records.

## Classification and quality criteria

The selection vocabulary maps phrases to subtopics. Titles and types can provide direct evidence, as can an exact match to a dedicated subcollection. Subjects, keywords, contextual collections, manufacturers, and inventors can corroborate that evidence, and the beginning of the description provides supplementary evidence. For example, the optics rule recognizes instruments such as microscopes, spectrometers, and interferometers. A broad term like `optics` needs corroboration from another field. The system records matched terms by subtopic and field. The analysis used no trained classifiers. The pilot with eight fixed prefixes per unit detected portraits, ephemera, and broad subcollections that could yield incidental relevance. A final review of the projection removed assignments based solely on labels such as `Computers & Business Machines` and `Measuring & Mapping`, as well as some documentary patterns and particular lexical associations. Records of documentary interest to technology may still warrant editorial exceptions. [selection-rules.json](selection-rules.json)

Narrative notes use descriptive, historical, and exhibition labels, with HTML normalization, removal of known administrative blocks, and exact paragraph deduplication within each record. The text retains source labels. Physical descriptions and structured fields remain separate. Searches for signs of history, use, operation, and people are heuristic. Fields can support specific questions with few words, and text volume can grow through bibliographic references, repetitions, or series catalogs. Useful dates have an interpretable year, range, or century in a field without an explicitly administrative role. Faceted dates without a free-text equivalent and uninterpreted fields have dedicated indicators. The rules keep inscription, design, patent, and manufacture dates distinct. The manufacturer/inventor count requires an informative name with an explicit role, including related roles such as manufacturer, designer, and patent holder.

The metadata license comes from `metadata_usage.access`. The **CC0 photo** column requires an `Images` item with `usage.access=CC0` and an HTTP(S) URL in the content, resource, or thumbnail. Identical assets count once per record. Explicit signs of renders, diagrams, or placeholders in media titles, captions, or descriptions are tracked separately. This procedure measures **photo candidates**. The schema cannot distinguish some scans or inventory views from object photos. A declared variant requires two resource URLs with different labels or dimensions on the same licensed asset. A digital 3D package requires a 3D media type, a URL, and its own license. Physical model type is inferred from the catalog title and type and may coexist with a 3D package. Smithsonian policy allows CC0 content reuse and recommends attribution. Media rights, privacy, and other applicable rights are separate layers. [Open Access FAQ](https://www.si.edu/openaccess/faq) · [EDAN schema](https://github.com/Smithsonian/edan-schemas) · [Terms of use](https://www.si.edu/termsofuse)

| Group | Operational screening rule | Product role |
| --- | --- | --- |
| A | Verifiable identity, CC0 metadata, CC0 photo, informative title, and at least one presentation signal. | Gallery, filters, exploration, and relationships between objects. |
| B | Identity, CC0 metadata, and informative title. Requires a narrative of ≥40 words with an additional evidence signal, or 15–39 words covering use, technique, or history with an identified date or agent. Excludes components without context. | Evidence for specific claims, with or without a photograph. |
| C | A and B, ≥120 words, a narrative signal, and two of useful date, manufacturer, subject, and physical description. | Screening for highlights and exhibitions, subject to review of the photo, narrative, and relevance. |

A/B/C are properties of the same record. Presentation can be improved, evidence classified, and repetition limited within one collection while the decision on separate retrieval representations remains open. A B item with an image can still fall outside A if it fails the presentation rule. The thresholds support scenario comparison and editorial review.

## Counts and intersections

| Subset | Records | CC0 metadata | CC0 photo | ≥2 CC0 photos | CC0 3D | Narrative | Useful date | Manufacturer / inventor |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| NMAH · raw | 1,318,820 | 1,318,820 | 12,348 | 4,787 | 32 | 175,434 | 521,677 | 437,745 |
| NMAH · relevant | 114,012 | 114,012 | 2,119 | 971 | 6 | 35,789 | 40,264 | 46,325 |
| NASM · raw | 1,012 | 1,012 | 996 | 954 | 4 | 476 | 400 | 839 |
| NASM · relevant | 710 | 710 | 694 | 664 | 4 | 425 | 342 | 621 |
| Unique total · raw | 1,319,832 | 1,319,832 | 13,344 | 5,741 | 36 | 175,910 | 522,077 | 438,584 |
| Unique total · relevant | 114,722 | 114,722 | 2,813 | 1,635 | 10 | 36,214 | 40,606 | 46,946 |

All illustrated candidates have declared variants and access beyond the thumbnail. In **2,801**, the smaller declared dimension of at least one photo reaches 640 px. Two raw records fail the verifiable identity check. Before grouping by record, the census counted 30,406 CC0 image entries and 38 CC0 digital 3D package entries. Of the **36 raw records with 3D**, **10** pass thematic relevance screening.

| Narrative length | None | 1–39 | 40–119 | 120–299 | ≥300 |
| --- | ---: | ---: | ---: | ---: | ---: |
| NMAH · raw | 1,143,386 | 62,214 | 74,312 | 27,259 | 11,649 |
| NMAH · relevant | 78,223 | 10,814 | 15,200 | 7,532 | 2,243 |
| NASM · raw | 536 | 28 | 65 | 192 | 191 |
| NASM · relevant | 285 | 20 | 48 | 173 | 184 |
| Unique total · raw | 1,143,922 | 62,242 | 74,377 | 27,451 | 11,840 |
| Unique total · relevant | 78,508 | 10,834 | 15,248 | 7,705 | 2,427 |

| Candidates by museum | Photo + narrative | Photo + ≥40 | Photo + ≥120 | A | B with photo | B without photo | C |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| NMAH | 1,846 | 1,511 | 509 | 1,985 | 1,501 | 24,024 | 389 |
| NASM | 409 | 389 | 341 | 694 | 391 | 16 | 288 |
| Unique total | 2,255 | 1,900 | 850 | 2,679 | 1,892 | 24,040 | 677 |

All records with a photo and a narrative of ≥40 or ≥120 words have identity and CC0 metadata. There are 25,932 B records. Narrative indicators mark history for 5,707 candidates, purpose for 6,223, technique or operation for 6,914, and relationships for 5,706. These are independent signals and can overlap. For dates, 2,104 candidates have a free-text field without a useful date under the rule and 126 have only an interpretable chronological facet. For discovery, 787 A records fall outside the B group with photos.

| Subject | Relevant | CC0 photo | Narrative | Photo + ≥40 | Photo + ≥120 | A | B without photo | C |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Astronomy and space | 679 | 134 | 401 | 127 | 106 | 134 | 209 | 87 |
| Physics and instruments | 11,843 | 242 | 5,810 | 132 | 49 | 242 | 3,893 | 36 |
| Medicine and biology | 59,848 | 1,046 | 14,491 | 690 | 93 | 926 | 8,060 | 49 |
| Communication | 12,685 | 298 | 3,023 | 217 | 65 | 298 | 2,373 | 54 |
| Computing and mathematics | 12,455 | 353 | 9,400 | 270 | 148 | 353 | 7,452 | 122 |
| Transport and aviation | 7,319 | 357 | 1,558 | 259 | 223 | 343 | 1,183 | 203 |
| Navigation and timekeeping | 4,546 | 209 | 624 | 35 | 21 | 209 | 529 | 15 |
| Energy and industry | 9,981 | 435 | 3,370 | 364 | 244 | 435 | 2,135 | 190 |

There are **119,356 assignments across the eight subjects** for **114,722 unique records**. A total of 4,438 records have two subjects and 98 have three.

| Subject | NMAH relevant | NMAH photo | NMAH photo + ≥120 | NASM relevant | NASM photo | NASM photo + ≥120 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Astronomy and space | 576 | 36 | 35 | 103 | 98 | 71 |
| Physics and instruments | 11,763 | 162 | 37 | 80 | 80 | 12 |
| Medicine and biology | 59,848 | 1,046 | 93 | 0 | 0 | 0 |
| Communication | 12,652 | 266 | 50 | 33 | 32 | 15 |
| Computing and mathematics | 12,441 | 339 | 142 | 14 | 14 | 6 |
| Transport and aviation | 7,044 | 93 | 34 | 275 | 264 | 189 |
| Navigation and timekeeping | 4,371 | 34 | 18 | 175 | 175 | 3 |
| Energy and industry | 9,881 | 335 | 160 | 100 | 100 | 84 |

The statistics JSON contains the other indicators by museum, subject, and subtopic. The dataset favors **aviation, propulsion, and industrial patent models** for evidence and images. **Medicine and biology** leads raw visual supply, concentrated in pharmacy and containers. **Calculation and mathematical models** account for nearly all highlights in Computing and Mathematics. **Astronomy and space** have a smaller supply with strong text usability and 3D models. **Navigation and timekeeping** have 209 A and 15 C, with many flight instruments. **Communication** is stronger in signal transmission and recording than in photography. [Statistics JSON](statistics.json)

| Subtopics and diagnostic subsets | Relevant | A | B with photo | B without photo | C |
| --- | ---: | ---: | ---: | ---: | ---: |
| Astronomical observation | 436 | 42 | 41 | 186 | 38 |
| Space exploration | 247 | 96 | 90 | 23 | 52 |
| Optics and microscopy | 1,198 | 25 | 22 | 413 | 3 |
| Measuring instruments | 9,063 | 229 | 122 | 2,921 | 35 |
| Electricity and magnetism | 1,373 | 61 | 3 | 252 | 1 |
| Medical instrumentation | 11,185 | 37 | 24 | 2,103 | 3 |
| Signal transmission and recording | 9,227 | 271 | 200 | 2,139 | 46 |
| Photography | 3,513 | 27 | 24 | 243 | 8 |
| History of computing | 6,607 | 16 | 9 | 3,011 | 4 |
| Calculation and mathematics | 6,421 | 339 | 265 | 4,956 | 120 |
| Digital computing | 1,636 | 0 | 0 | 953 | 0 |
| Propulsion and engines | 946 | 192 | 190 | 284 | 137 |
| Civilian clocks and chronometers | 3,737 | 17 | 11 | 210 | 5 |
| Industrial automation | 12 | 1 | 1 | 0 | 1 |

Electricity and magnetism, digital computing, civilian clocks and chronometers, and industrial automation were measured by an additional diagnostic rule on title and type. Zero in digital computing means that no record met both A screening and this lexical subset.

## Concentration and diversity

The census found no duplicate catalog IDs or ARKs shared across records. Among candidates, **54,555** records belong to repeated normalized-title groups. Among A, **669** records fall into **158** groups. **2,921 records** share normalized titles and narratives. The Bell Laboratories X‑66744 schematic series is one example, with **155 records** sharing the same title and text. **101 image identifiers** occur in more than one candidate, totaling 272 record–image associations. This measures repeated references without comparing pixels across media with different IDs.

The two Florentine Bottle records in the sample have distinct IDs and photos and share the same 32-word description. Group A includes **573** apothecary-family markers, **230** mathematical models, **187** printing patent models, and **75** aircraft indicators. These are examples of series with partial coverage. A also has markers for **508** patent models, **298** physical models, **67** components, **5** prototypes, **3** reproductions, and **2** replicas. Markers can overlap. An absent marker leaves originality unconfirmed.

Preserve distinct IDs for different specimens. Group by series, object type, and manufacturer, and use shared image references as an additional signal. In a general gallery, start with one representative per family on the first screen and offer deeper exploration of the series through a related collection. In search results, retain variants that answer an explicit comparison or show verifiable differences in mechanism, period, maker, or application. Two models of the same machines can show different technical stages. Keep a batch of bottles sharing a description from displacing distinct techniques, periods, and instruments.

## Qualitative validation and differences between sources

I reviewed **25 records** covering the eight subjects, tiers A/B/C, series, and exclusions. I checked **13 IDS URLs from 11 records**. All returned HTTP 200 and a decodable image. Two assets were measured in derivatives of approximately 150 and 640 px. I also tested **11 record URLs**. The NASM Wright Flyer catalog page returned 200 with the record identifier. In direct requests, NMAH addresses returned 403 intermittently. The arithmometer and compass records could be checked through indexed official pages. [Thomas Arithmometer](https://www.si.edu/object/thomas-arithmometer%3Anmah_690692) · [Geologist’s Compass](https://collections.si.edu/search/detail/edanmdm%3Anmah_762333?print=yes)

| Unit | S3 records | API total | S3 CC0 photo | API CC0 media | API image and CC0 facets |
| --- | ---: | ---: | ---: | ---: | ---: |
| NMAH | 1,318,820 | 1,318,816 | 12,348 | 12,354 | 12,348 |
| NASM | 1,012 | 1,012 | 996 | 996 | 996 |

NMAH totals differ by four records. The targeted searches returned 141 matches for telegraphs, microscopes, or calculators at NMAH and 413 for satellites, aircraft, or telescopes at NASM. The 24 records returned in those two subsets were present in S3 and contained CC0 media under the automated rule. Supplementary searches did not establish a reserve of new photos in the API. The OCR technical magazine file returned by general search illustrates an editorial gap. It is in S3, but the rule excludes it from the gallery. The record describes recognition technology and could support an exhibition on automation. Equal totals do not establish equal sets. Five verification attempts through the individual record endpoint returned HTTP 429 with the public demonstration key. The JSON contains valid search counts and the media breakdown of responses. [Smithsonian API](https://edan.si.edu/openaccess/apidocs/) · [Developer Tools](https://www.si.edu/openaccess/devtools)

The inspection combined known prototype references, candidates with brief text, records without media, and examples of exclusion or duplication. It tests how the heuristic behaves and does not support extrapolating selection precision. Media rights come from snapshot markers and, where a response was obtained, the API. HTTP status and decoding confirm that a file was delivered. Visual inspection checks what the photo depicts and how well the object can be presented.

- The Wright Flyer combines a long narrative, contextual views, and a digital 3D package. The 1:5 Hubble model is visually legible and has a 109-word narrative identifying the physical model. [Wright Flyer](https://airandspace.si.edu/collection-objects/1903-wrightflyer/nasm_A19610048000) · [Hubble model](https://www.si.edu/object/nasm_A19830233000)
- The first view of the flap indicator frames the object well, but the dial occupies little space and the record has no narrative. Salk's syringe appears in a group photo with vials. The caption and placement need to make clear which object is described. The Morse-Vail key thumbnail is sharp, and higher resolution makes the base and contacts easier to see. [Flap indicator](https://www.si.edu/object/nasm_A19602834000) · [Syringe](https://www.si.edu/object/nmah_734498) · [Morse-Vail key](https://www.si.edu/object/nmah_1096762)
- The pendulum quadrant explains in 31 words that it was designed to determine latitude at sea. Its photo shows the form and an inventory label at the edge. The record entered Physics and lost its broad navigation assignment under the final rule, an example of incomplete subject coverage. The Wheeler model of spherical triangles supports a short description and documents a discrepancy between the date field and a pencil inscription. [Pendulum quadrant](https://www.si.edu/object/nmah_1167871) · [Wheeler model](https://www.si.edu/object/nmah_1066637)
- The reading telescope illustrates a broad subject label because the record describes use with instrument scales and mirrors. The geologist's compass describes graduation, a variation scale, and surveying use and has no CC0 image in the snapshot. The carbon microphone explains the purpose of its elastic suspension in 68 words and also has no photo in the batch. Both show how B can support an explanation about a related object displayed in the gallery. Cite the source of each claim. [Compass](https://collections.si.edu/search/detail/edanmdm%3Anmah_762333?print=yes) · [Microphone](https://www.si.edu/object/nmah_713167)
- The `Child walking` record was excluded and its IDS file showed digitized motion-study strips. The series is borderline for an exhibition on scientific photography. A standalone title and no narrative give too little for automatic assignment. The sailor's embroidery was a pilot false positive because of maritime associations. The final rule excluded it. [Motion study](https://americanhistory.si.edu/collections/object/nmah_1855544) · [Embroidery](https://www.si.edu/object/nmah_633610)

## Scenarios and text preparation

The simulation prioritizes A, then B without photos. Within each group, it rotates the eight primary subjects and prioritizes C, evidence, media, and metadata. The primary subject of a multilabel record is the least supplied in that set, for sizing only. The 1,000-object gallery also caps each normalized title at five records and each identified recurring series at 80. Applied to all A records, these limits leave **1,809 candidates**. All three mixed scenarios retain all 2,679 A records and assume no full editorial review.

| Scenario | Visual coverage | B | C | No narrative | 1–39 | 40–119 | 120–299 | ≥300 | Distinct titles |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1,000 · gallery | 100.0% | 894 | 545 | 92 | 15 | 255 | 389 | 249 | 902 |
| 5,000 · mixed | 53.6% | 4,213 | 677 | 470 | 351 | 1,237 | 1,477 | 1,465 | 3,872 |
| 10,000 · mixed | 26.8% | 9,213 | 677 | 470 | 368 | 3,151 | 3,946 | 2,065 | 7,762 |
| 25,000 · mixed | 10.7% | 24,213 | 677 | 470 | 900 | 13,518 | 7,689 | 2,423 | 18,915 |

| Primary subject | 1,000 · gallery | 5,000 · mixed | 10,000 · mixed | 25,000 · mixed |
| --- | ---: | ---: | ---: | ---: |
| Astronomy and space | 112 | 343 | 343 | 343 |
| Physics and instruments | 127 | 523 | 1,319 | 3,558 |
| Medicine and biology | 127 | 1,211 | 2,007 | 7,332 |
| Communication | 127 | 583 | 1,379 | 2,435 |
| Computing and mathematics | 127 | 609 | 1,404 | 6,729 |
| Transport and aviation | 127 | 618 | 1,413 | 1,492 |
| Navigation and timekeeping | 126 | 507 | 733 | 733 |
| Energy and industry | 127 | 606 | 1,402 | 2,378 |

In the 25,000-record scenario, Medicine and Biology and Computing and Mathematics total 14,061 primary records, more than 56% of the scenario. This volume contains 1,337 mathematical model markers, compared with 61 in the 1,000-object gallery. Lower visual coverage and concentration in the mixed corpus reduce the benefit of promoting it as a visitor collection. With about 26,700 records in the simulated union, the shortfall is **23,281** records for **50,000** and **73,281** for **100,000**, even in mixed mode.

| Scenario | Normalized JSONL (MB) | Record text (MB) | Median tokens per record | p90 tokens per record |
| --- | ---: | ---: | ---: | ---: |
| 1,000 · gallery | 4.59 | 2.28 | 345 | 1,324 |
| 5,000 · mixed | 16.17 | 9.16 | 359 | 779 |
| 10,000 · mixed | 26.25 | 16.36 | 321 | 696 |
| 25,000 · mixed | 49.78 | 31.60 | 259 | 545 |

| Scenario | Representation | Vectors | Tokens | US$ small | US$ large |
| --- | --- | ---: | ---: | ---: | ---: |
| 1,000 · gallery | One record | 1,000 | 545,840 | 0.011 | 0.071 |
| 1,000 · gallery | Selective splitting | 1,582 | 562,989 | 0.011 | 0.073 |
| 1,000 · gallery | Discovery + evidence | 2,476 | 601,633 | 0.012 | 0.078 |
| 5,000 · mixed | One record | 5,000 | 2,221,727 | 0.044 | 0.289 |
| 5,000 · mixed | Selective splitting | 6,830 | 2,214,242 | 0.044 | 0.288 |
| 5,000 · mixed | Discovery + evidence | 11,043 | 2,397,027 | 0.048 | 0.312 |
| 10,000 · mixed | One record | 10,000 | 4,030,216 | 0.081 | 0.524 |
| 10,000 · mixed | Selective splitting | 12,459 | 4,010,094 | 0.080 | 0.521 |
| 10,000 · mixed | Discovery + evidence | 21,672 | 4,310,465 | 0.086 | 0.560 |
| 25,000 · mixed | One record | 25,000 | 7,994,846 | 0.160 | 1.039 |
| 25,000 · mixed | Selective splitting | 27,757 | 7,972,636 | 0.159 | 1.036 |
| 25,000 · mixed | Discovery + evidence | 51,972 | 8,471,002 | 0.169 | 1.101 |

Selective splitting can reduce cost when omitting structured fields from long chunks saves more than the overlap costs. Omitting these fields changes the available context and needs retrieval evaluation.

| Raw Float32 in MB | Representation | 256 | 512 | 768 | 1,024 | 1,536 |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| 1,000 · gallery | One record | 1.02 | 2.05 | 3.07 | 4.10 | 6.14 |
| 1,000 · gallery | Selective splitting | 1.62 | 3.24 | 4.86 | 6.48 | 9.72 |
| 1,000 · gallery | Discovery + evidence | 2.54 | 5.07 | 7.61 | 10.14 | 15.21 |
| 5,000 · mixed | One record | 5.12 | 10.24 | 15.36 | 20.48 | 30.72 |
| 5,000 · mixed | Selective splitting | 6.99 | 13.99 | 20.98 | 27.98 | 41.96 |
| 5,000 · mixed | Discovery + evidence | 11.31 | 22.62 | 33.92 | 45.23 | 67.85 |
| 10,000 · mixed | One record | 10.24 | 20.48 | 30.72 | 40.96 | 61.44 |
| 10,000 · mixed | Selective splitting | 12.76 | 25.52 | 38.27 | 51.03 | 76.55 |
| 10,000 · mixed | Discovery + evidence | 22.19 | 44.38 | 66.58 | 88.77 | 133.15 |
| 25,000 · mixed | One record | 25.60 | 51.20 | 76.80 | 102.40 | 153.60 |
| 25,000 · mixed | Selective splitting | 28.42 | 56.85 | 85.27 | 113.69 | 170.54 |
| 25,000 · mixed | Discovery + evidence | 53.22 | 106.44 | 159.66 | 212.88 | 319.32 |

With float16, each raw size is 50% of float32. With int8, it is 25%. For example, with one vector per object at 1,536 dimensions, the 1,000-object gallery uses **6.14 / 3.07 / 1.54 MB**. The 25,000-record mixed scenario with discovery and evidence representations uses **319.32 / 159.66 / 79.83 MB** at the same dimension. The retrieval impact of lower precision remains open.

Each scenario uses local measurements of English text as published, with `cl100k_base`. A document combines title, type, dates with roles, people and institutions, places, subjects, physical description, and narrative. The normalized payload is UTF‑8 JSONL with source IDs and URLs, metadata, license, groups, up to three photos, and one 3D package per item. Measured bytes exclude media, raw content, engine storage, versions, and payload duplication across chunks. Photo coverage follows the media heuristic.

- **One vector per record.** The simple discovery baseline. It mixes aspects of the same object in long records, which may weaken retrieval of a specific sentence. An answer can still cite the original passage if the system retains labels, order, and offsets. The simulation caps each input at 8,191 tokens and records the distribution before truncation.
- **Selective splitting.** Keep a record in one document up to 512 tokens. When the narrative supports multiple chunks, use 448-token windows with 64-token overlap and the title as a prefix. Windows approximate volume. In a retrieval prototype, splitting by section or paragraph makes citations easier to read and should preserve ID, field label, and offsets. Collapse multiple results for the same object in the presentation.
- **Separate representations for discovery and evidence.** Use a structured discovery summary of up to 256 tokens and narrative passages for B. A short B record has one evidence passage in addition to its discovery representation. This may improve evidence precision for a claim and increases vector count, token volume, and the complexity of combining and calibrating results. Both representations can share IDs and structured data. The decision depends on measuring retrieval and citations with real queries.

Raw vector size is the number of vectors multiplied by dimensions and bytes per coordinate. Float32 uses four, float16 two, and int8 one, before quantization scales and other ancillary data. Total storage includes separate space for the index, engine structures, keys, payloads, logs, replicas, and backups. Without a chosen implementation, adding the raw vector and JSONL bytes gives only a data-size reference. Values by precision and dimension are in the statistics JSON. [Statistics JSON](statistics.json)

The regular prices checked on December 5, 2026 were **US$0.02 per million input tokens** for `text-embedding-3-small` and **US$0.13** for `text-embedding-3-large`. Both remained listed. Prices are multiplied by measured totals for the initial load and exclude answer generation, query embeddings, new versions, storage, indexing, traffic, hosting, and taxes. The investigation made no embedding calls. Dimensions, precision, and potential Batch discounts are decisions for later. [Small model](https://developers.openai.com/api/docs/models/text-embedding-3-small) · [Large model](https://developers.openai.com/api/docs/models/text-embedding-3-large) · [Embedding guide](https://developers.openai.com/api/docs/guides/embeddings)

## Gaps and selective expansion

Prioritize gaps with few quality options and let those gaps guide the scale of expansion.

- **National Postal Museum.** The query returned 129 matches and yielded a plate from a Transorma sorting machine, two photographs of workers, and a pin unrelated to automation. The museum documents mechanical mail sorting and optical character recognition. It is the first candidate for a targeted industrial automation supplement. [Mail Processing Machines](https://postalmuseum.si.edu/research-article/machines-or-bust/mail-processing-machines)
- **Smithsonian Libraries and Archives.** The query returned 114 matches, and the four checked records exposed no CC0 image under the media rule. The Dibner Library documents astronomy, mathematics, physics, and instruments. Prioritize identifiable works or pages for historical evidence, checking the license of each asset. [Dibner Library](https://library.si.edu/libraries/dibner) · [Reuse policy](https://library.si.edu/copyright)
- **National Museum of Natural History.** The meteorite query returned 7,570 matches. The four sampled results were specimen records with CC0 images, including variants with similar numbers. Incorporate a small selection only if an exhibition covers the discovery, collection, or scientific analysis of meteorites. [Mineralogy collections](https://naturalhistory.si.edu/research/mineral-sciences/collections-overview)

The first launch fits within the two main units. Selective expansion within the Smithsonian makes sense for industrial automation and specialized historical sources when exhibitions need them. The three searches were API probes. Their totals are excluded from the eligibility census.

## Recommendation

1. **Launch with around 1,000 illustrated objects.** The simulation yields 545 C candidates, 894 A records with B evidence, and primary representation across all eight subjects. Select the most distinct C candidates first and fill the gallery with A records covering subtopics and functions absent from the chosen highlights.
2. **Expand to 1,500–1,800 following editorial review.** Accept brief records that identify the object and its purpose, material, or context well. An object with little text can be explored visually and used in exhibitions when a specific claim about it is supported by an identified source. Explicitly label the nature of the object when it is a confirmed original, prototype, physical model, patent model, replica, reproduction, or component.
3. **Use B records without photos as supplementary sources.** Include a subset selected for coverage and connection to the gallery. The public collection can require CC0 photos while the evidence layer cites a record without a photo by ID, source, and passage. Keep the properties of each specimen tied to that specimen in the presentation.
4. **Control series concentration in results and exhibitions.** Diversify by type, manufacturer, period, mechanism, and shared image. Keep useful variants accessible by explicit search or a series page.
5. **Leave retrieval decisions to the multilingual experiment.** Compare search by record and by passage, small and large models, dimensions, numeric precision, and the need for distinct representations in English, Italian, and Brazilian Portuguese. Measure coverage of rare subjects, citation precision, diversity in top results, and the effect of B records without photos. Choose the database, index, total storage, and infrastructure after that evaluation.

## Reproduction

Run these commands from the repository root with Python 3.13 available. `orjson` speeds up reads, and the script falls back to the standard library. On its first run, `tiktoken` downloads only the public vocabulary needed for the local count. Pillow is used to verify photos. Using the same ETag for each shard reproduces the same read as long as files remain in S3 or are stored locally. To investigate a later publication, use a fresh cache. The statistics replicate the run manifest with keys, bytes, lines, and ETags.

```bash
cd research/collection-sizing
export UV_CACHE_DIR="$PWD/.cache/uv"
uv pip install --target .cache/deps --python 3.13 \
  'orjson==3.11.5' 'tiktoken==0.12.0' 'pillow==12.0.0'
export PYTHONPATH="$PWD/.cache/deps"
uv run --no-project --python 3.13 python snapshot.py
uv run --no-project --python 3.13 python analyze.py
uv run --no-project --python 3.13 python verify.py --api --extra
uv run --no-project --python 3.13 python summarize.py
```

The Git-ignored cache contains `snapshot.json`, `raw/<unit>/<prefix>-<etag>.txt` files, the `analysis.sqlite` checkpoint, auxiliary API JSON, and `candidates.jsonl`. The last has one candidate record per line with ID, museum, S3 source and offset, evidence by field, media and license, original narrative, dates, object-nature markers, and quality groups. SQLite also holds a small deterministic selection of excluded records for comparison. `analyze.py --pilot` creates a separate database with eight fixed prefixes per unit. `summarize.py --counts-only` regenerates local aggregates without recalculating the scenarios. To reproduce URL checks, pass the `[id, purpose, URL]` triples from `direct_urls` as a JSON list to `verify.py --checks`. The selection and human review observations are in a separate file. [statistics.json](statistics.json) · [representative-records.json](representative-records.json)

Integrity checks reconciled size, MD5, IDs, total lines, absence of parsing failures, the five text bands, A/B/C intersections, and the sum of multilabel category counts. The conclusion depends on the open snapshot of these units and the exploratory rules. Absence from the export may reflect publication, digitization, or rights. Direct inspection had deliberately limited coverage, particularly for view quality, catalog conditions, and false negatives.
