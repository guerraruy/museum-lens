# MuseumLens AI — Illustrated collection expansion

Investigation completed on December 5, 2026.

**Add the Deutsches Museum as the second primary source and build toward 2,000 illustrated objects first.** The data supports an editorial target of **5,000**, with a later expansion to **10,000** if image delivery and thematic coverage hold. **25,000** pass quantitative screening, but German records would dominate and about 60% of objects would lack narratives. **50,000 and 100,000** exceed the identified illustrated collection.

The German census found **56,373 unique records**, **36,544 potentially relevant records**, **35,620 relevant records with a declared CC BY-SA 4.0 image**, and **32,225 candidates for visual exploration**. There are **6,458** relevant records with both an open image and textual evidence, and **1,326** priority records. The main gain is visual material for computing, electronics, microscopy, medical instrumentation, clocks, and automation. The gallery presents **30 reviewed objects**, 26 German and four from additional Smithsonian units. [Gallery](gallery.html)

## Deutsches Museum

Zenodo identified record **23390321**, version **2026Q2**, as the latest in the series on the consultation date. It was published July 1, 2026. The datasheet lists a quarterly cadence. Each publication is a static, citable copy. The compressed archive is **23,242,850 bytes**, and the datasheet is **235,040 bytes**. The uncompressed XML totals **584,708,326 bytes**. The census read one member at a time directly from the TAR and examined all **56,373 UTF‑8 XML files** in LIDO 1.1. The file's MD5 matches the published value. The census found distinct published IDs, inventory numbers, and URLs, with no parsing failures. The archive contains references to photographs and models rather than their files. [Zenodo](https://zenodo.org/records/23390321) · [Latest-version endpoint](https://zenodo.org/api/records/23390321/versions/latest) · [Official datasheet](https://zenodo.org/records/23390321/files/Datasheet%20for%20Deutsches%20Museum%20Object%20Collection%20Metadata.pdf)

The rule combines the institution's `dm:fasy` classification tree with titles, subjects, and indications of a technical relationship in broad branches. Subjects overlap. Photography, printing, and manufacturing require additional lexical confirmation in the broader branches. Explicitly general series, such as toy cars and ephemera, are excluded. The process retains links between navigation and aviation, electronics and measurement, and robotics and computing. It still accepts inventory items associated with instruments and devices, such as exhibition materials or accessories classified in the same family. It can miss technical objects in excluded branches. Relevance counts reflect this heuristic over the full export.

### Images, texts, and intersections

| Indicator | Raw export | Relevant records |
| --- | ---: | ---: |
| Records | 56,373 | 36,544 |
| Identity, title, and source | 56,373 | 36,544 |
| Licensed metadata | 56,373 | 36,544 |
| Referenced image with an open license | 55,375 | 35,620 |
| Multiple open images | 44,009 | 28,642 |
| With an open 3D model | 187 | 169 |
| Substantial narrative | 9,836 | 9,155 |
| Specification or technical signal | 6,363 | 5,556 |
| With a useful date in an event | 31,308 | 23,542 |
| With a production, invention, or design agent | 10,190 | 9,162 |
| Image and narrative ≥40 words | 6,214 | 5,752 |
| Image and narrative ≥120 words | 1,856 | 1,713 |
| A · visual exploration | 32,225 | 32,225 |
| B · allows records without photos | 6,557 | 6,557 |
| B · with open image | 6,458 | 6,458 |
| B · without open image | 99 | 99 |
| C · editorial priority | 1,326 | 1,326 |

| Substantial narrative | Raw export | Relevant records |
| --- | ---: | ---: |
| No narrative | 46,537 | 27,389 |
| 1–39 words | 3,535 | 3,323 |
| 40–119 | 4,420 | 4,096 |
| 120–299 | 1,682 | 1,542 |
| ≥300 | 199 | 194 |

All **172,871 image resources** and **190 3D resources** list **CC BY-SA 4.0** in the resource credit. The 3D entries reference 143 GLB and 47 SOG resources, which may represent different formats of the same object. The export showed no CC0, PDM, CC BY without ShareAlike, restricted, or unlabeled assets. These are counts of the archive's declarations. The published export may omit restricted media, and the LIDO type `image` covers inventory views and scans as well as photographs. The license is in `rightsResource/creditLine`. The credit identifies the rights holder and, when supplied, the photographer or producer. The record text field declares CC BY-SA 4.0 for every record. I observed no separate license for individual descriptive notes. The published package license covers supplied metadata and does not transfer rights to linked publications, external text, or other resources. [Zenodo and datasheet](https://zenodo.org/records/23390321) · [Museum portal policy announcement](https://blog.deutsches-museum.de/2022/03/11/relaunch-deutsches-museum-digital)

**36,905 records** had a standard editorial notice of about 112 words. Narrative counts exclude this notice and identifiable administrative notes. They use `context` and count `techdata` separately. The raw export has **9,836 substantial narratives**, and **9,155** are in relevant records. Date and manufacturer counts use explicit events and roles, preserving literal values, ranges, and approximations. Signals of history, purpose, and technique are lexical. Brief technical records can answer specification questions even when their narrative falls below tier B.

The classification uses A for identifiable records with licensed metadata, a declared open image, and a minimum presentation description. B requires an additional evidence signal and at least 40 narrative words, or 15–39 with purpose, technique, or history and an identified date or agent. C is the intersection of A and B with at least 120 words, a narrative signal, and two structured signals. The rule is comparable to EDAN and here uses events and FASY classification as well as a more conservative exclusion of components without visual context. A usable derivative still needs verification.

**Language.** All **56,373 descriptive blocks** declare German. Titles and narratives available in this export inherit German or use the same marking, and no official German–English record pairs were observed. English occurs in schema names, ontology terms, brands, and proper names. The English-language portal interface does not establish that translated records exist. The investigation did not run automatic language detection on each text or translate the collection.

### Gaps and diversity

| Subject | Relevant | Open image | A | B with image | C |
| --- | ---: | ---: | ---: | ---: | ---: |
| Astronomy and space exploration | 1,053 | 1,049 | 1,016 | 569 | 116 |
| Physics and scientific instruments | 6,619 | 6,587 | 5,453 | 714 | 416 |
| Medicine and biology | 4,664 | 4,654 | 4,610 | 781 | 53 |
| Communication | 4,821 | 4,808 | 4,170 | 545 | 87 |
| Computing and mathematics | 4,621 | 4,590 | 4,436 | 717 | 154 |
| Transport and aviation | 7,885 | 7,827 | 7,760 | 2,568 | 387 |
| Navigation and timekeeping | 1,433 | 1,424 | 1,285 | 534 | 105 |
| Energy and industry | 7,401 | 6,610 | 5,410 | 812 | 175 |

There are **38,497 thematic assignments** across 36,544 unique records. The lexical subsets below overlap, including within a single subject. Some categories, such as navigation, also include systems and accessories.

| Gap subset | Relevant | A | B with image | C |
| --- | ---: | ---: | ---: | ---: |
| Digital and historical computers | 684 | 676 | 52 | 8 |
| Calculating instruments | 2,563 | 2,437 | 605 | 147 |
| Microprocessors | 119 | 119 | 2 | 0 |
| Electronics | 1,215 | 1,180 | 27 | 3 |
| Automation | 408 | 345 | 32 | 1 |
| Robotics | 186 | 167 | 32 | 2 |
| Optics and microscopy | 1,935 | 1,875 | 191 | 43 |
| Microscopy | 673 | 663 | 77 | 28 |
| Medical instrumentation | 1,929 | 1,879 | 118 | 14 |
| Electricity and magnetism | 447 | 398 | 29 | 9 |
| Civilian clocks and chronometers | 712 | 608 | 307 | 83 |
| Navigation instruments and items | 2,817 | 2,678 | 786 | 201 |
| Photography | 2,177 | 2,098 | 289 | 33 |
| Propulsion and engines | 2,257 | 2,068 | 671 | 148 |

The gap between image supply and explanatory material is especially important for **microprocessors** and **robotics**. The Intel 4004, its chip development system, the Zuse Z 22, and the KUKA robot are visually useful. The records for these examples have little or no substantial narrative. The IBM 650, Leica I, endoscopy system, and replica of the first tunneling microscope offer more context. The Macintosh 512K record lists production in 1983, and Apple lists the model's launch in September 1984. The gallery distinguishes the two events. [Apple, Macintosh 512K](https://support.apple.com/en-us/112187) · [Gallery and selected records](gallery.html)

Among A candidates, **6,137** belong to groups with repeated normalized titles. The slide rules and calculating discs class has **1,505** candidates, and the onboard systems and equipment class has **1,071**. There are **689 image URLs shared across A records**, in **2,335 associations**. One URL depicts a group of 19 specimens. Matching titles or photographs can indicate a series or a group image. Deduplicate records by identity and limit series in the presentation by FASY, type, manufacturer, and period. Within a series, distinguish useful differences in mechanism, scale, material, and use. The term **Original** in LIDO indicates cataloged object nature. For a historical model, it can identify the original model and leaves the nature of the represented machine as a separate question.

### Visual delivery verification

I checked the **first images of 32 A records**, four per primary subject, selected with a fixed hash of their IDs. **31** returned `info.json` with dimensions, and one returned HTTP 501. In all 31, the smaller original dimension exceeded 1,000 px. None of the checked `info.json` responses had a populated rights field. IIIF establishes technical capabilities, and LIDO supplies the license. Check for a Presentation manifest with credit where one is available. The XML omits resolution, preventing a precise estimate of full coverage. Legacy identifiers with escaped characters may work or fail. [IIIF Image API](https://iiif.io/api/image/3.0/) · [IIIF Presentation API](https://iiif.io/api/presentation/3.0/)

In the editorial selection, **26 of 27 German records** served a decodable photo. Both Réaumur thermometer references failed with HTTP 404. The four Smithsonian examples returned images. Inspection showed inventory backgrounds and scales, hard-to-read fossils, a shared view of the two P&P robots, and a micrograph of the Intel 4004 circuit. For display, choose a view that corresponds to the object. For example, the Transorma sign photograph shows the sign, and the text explains the machine. The selected photos use downsized, uncropped derivatives and individual credits. The four German record links tested did not load within the request timeout, although the ID and URL are in LIDO. Two Smithsonian short links returned 403 locally. The Transorma record has an official page verified separately. These observations do not estimate overall availability. [Official Transorma record](https://postalmuseum.si.edu/collections/object-spotlight/transorma-mail-sorting-machine-sign)

## Other Smithsonian units

Earlier NMAH and NASM results were reused in full. Other units were examined across **20 official shards**, five per unit or division, totaling **92,362,539 bytes** and **42,022 records** read. The samples use the same fixed prefixes in each division. Term counts measure occurrences within those shards and do not estimate populations. The API returned 429 on the new probe. The report retains valid queries from the preceding stage where available, with their own denominators.

| Division | Total prefix volume (MB) | Sample records | CC0 photos in sample | Thematic signal | Signal + photo | Signal + photo + ≥40 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| NMNH · mineralogy | 951.64 | 8,993 | 230 | 77 | 3 | 0 |
| NMNH · paleontology | 1,828.70 | 14,591 | 1,894 | 2,095 | 250 | 0 |
| National Postal Museum | 46.19 | 243 | 172 | 27 | 5 | 4 |
| Smithsonian Libraries and Archives | 1,934.57 | 18,195 | 4 | 525 | 0 | 0 |

- **National Museum of Natural History.** Mineralogy supports meteorites, planetary formation, and materials studies. Orgueil and Allende examples have open photos and usually require another source for narrative. In paleontology, “holotype” returns many specialized records with little context. Select specimens documenting discovery, method, or research history, such as Burgess Shale specimens, historical types, or objects used in taxonomic comparisons. Official unit counts do not measure the illustrated collection. [Mineralogy](https://naturalhistory.si.edu/research/mineral-sciences/collections-overview) · [Paleobiology](https://naturalhistory.si.edu/research/paleobiology/collections-overview) · [Meteorites and their stories](https://naturalhistory.si.edu/education/teaching-resources/earth-science/meteorites-messengers-outer-space)
- **National Postal Museum.** Five sampled records combine a matched term and a CC0 photo. Four have at least 40 words. The Touchamatic machine and Transorma sign expand communication and automation coverage. The earlier search returned 129 matches, including a sign and documentary photographs. This subset supports specific editorial sets on OCR, postage metering, sorting, and logistics. [Mail Processing Machines](https://postalmuseum.si.edu/research-article/machines-or-bust/mail-processing-machines) · [Images and rights](https://postalmuseum.si.edu/rights-and-reproductions)
- **Smithsonian Libraries and Archives.** The subset found works, technical texts, and catalogs, with low EDAN media coverage in the technical subset. The best first use is as a supplementary source for exhibitions. Verify rights to each book, sheet, or illustration in its own repository. Library policy distinguishes whole books from individual assets. The earlier search returned 114 matches, and the four records examined did not expose a CC0 image under the applied rule. [Dibner Library](https://library.si.edu/libraries/dibner) · [Heralds of Science](https://library.si.edu/digital-library/collection/heralds-of-science/about-heralds) · [Reuse policy](https://library.si.edu/copyright)

## Europeana

The German supply already supports the main expansion. Europeana was reviewed through documentation as a reserve. Its API requires a personal or project key and supports provider and reuse filters. A useful next subset would be **Rijksmuseum Boerhaave** for historical instruments, optics, and medicine if a gap persists after German curation. Check the provider, original ID, `edm:rights`, variants, and object links in the responsible repository. Aggregated pages and metadata can point to URLs of varying quality and stability and can duplicate records from an institution already incorporated. In a future probe, compare source IDs and assets before counting records. The documentation review assigned no volume and confirmed no Europeana assets for the collection. [APIs](https://pro.europeana.eu/page/apis) · [Provider and reuse filters](https://pro.europeana.eu/index.php/post/bulk-downloading-media-and-metadata-using-the-europeana-api) · [Europeana terms](https://www.europeana.eu/en/rights/terms-of-use) · [Boerhaave collection](https://www.rijksmuseumboerhaave.nl/en/collection)

## Source comparison

| Source and method | Relevant | Relevant with open image | Image + evidence | Languages | Observed licenses | Integration |
| --- | --- | --- | --- | ---: | ---: | ---: |
| Deutsches Museum · census | 36,544 | 35,620 | 6,458 | German | CC BY-SA 4.0 | Medium |
| Smithsonian NMAH/NASM · previous census | 114,722 | 2,813 | 1,892 | Predominantly English | CC0 1.0 | Already understood |
| NMNH mineralogy · S3 sample | 77 | 3 | 0 with ≥40 words | English and scientific names | CC0 for counted assets | Low format complexity, medium contextual effort |
| NMNH paleontology · S3 sample | 2,095 | 250 | 0 with ≥40 words | English and scientific names | CC0 for counted assets | Low format complexity, high selection effort |
| National Postal Museum · S3 sample | 27 | 5 | 4 with ≥40 words | English | CC0 for counted assets | Low |
| Smithsonian Libraries and Archives · S3 sample | 525 | 0 | 0 with ≥40 words | Mixed metadata and materials in several languages | CC0 for counted assets | Medium, with edition- or sheet-level rights |
| Europeana · documentation review | — | — | — | Multilingual | Varies by provider and asset | Medium to high without an institutional subset |

The first two rows use group B for the intersection. Sample rows use the 40-word cutoff and the thematic signal. These approaches retain separate denominators and methods.

## Licensing and cross-institution operation

For **CC BY and CC BY-SA**, retain the author or supplied credit, title or ID, source link, exact license, and applicable notices. Indicate changes. ShareAlike applies to publishing adapted material when the adaptation relies on the licensed rights. Aggregating independent photographs retains each photograph's license and does not extend ShareAlike to the application's code. Purely technical changes to format or scale are treated separately under the 4.0 license. Cropping, retouching, published translations, and a published database containing a substantial part of a protected database may require an assessment of the adaptation and sui generis rights. The example files carry a specific license for selected and normalized German metadata. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/legalcode.en) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/legalcode.en) · [Creative Commons FAQ](https://creativecommons.org/faq/)

**CC0** permits use without mandatory attribution under the instrument, while the institution recommends credit. **Public Domain Mark** communicates a declared status. Check provenance, work identity, and the relevant jurisdiction. A professional portfolio's free availability does not authorize NC material. The policy also excludes ND, use requiring individual authorization, unclear rights, and incompatible requirements. Permission to use a photo alone does not resolve third-party rights, privacy, or trademarks. General terms for the German institution's main site are more restrictive for site content. For this collection, the evidence is the explicit license in the dump and on each asset. Before distribution and storage at scale, confirm the scope of licensed use, how it relates to media service terms, and whether attributed copies can be retained. A successful HTTP response establishes neither traffic capacity nor continuing availability. [CC0](https://creativecommons.org/publicdomain/zero/1.0/) · [Public Domain Mark](https://creativecommons.org/publicdomain/mark/1.0/) · [Deutsches Museum general terms](https://www.deutsches-museum.de/museum/impressum) · [Smithsonian Open Access](https://www.si.edu/openaccess/faq)

### Preliminary normalization

| Information | Smithsonian EDAN | Deutsches Museum LIDO | Proposal |
| --- | --- | --- | --- |
| Identity and source | Unit, catalog ID, EDAN ID, ARK | `lidoRecID`, inventory number, `objectPublishedID`, release DOI | Namespaced key, original IDs, a resolvable record URL, and source version. |
| Title, language, and text | Title and notes with varied labels | Preferred title and variants, inherited language, `context` and `techdata` notes | Separate fields by language and purpose, preserving distinctions among texts and absent values. |
| Object nature and subjects | Object type, subjects, series, and title markers | Work type, FASY, subjects, and hierarchy paths | Original type and multilabel topics mapped with their source evidence. |
| Dates, people, and materials | Labeled dates and names, physical description | Events with roles, date ranges, GND IDs, materials, and measurements | Keep event relationships, units, and literal values alongside normalized forms. |
| Media and licenses | IDs, IDS URLs, variants, CC0 per item | IIIF service URL, order, rights holder, credit, and rights per resource | Asset list, service identifier and URL, license, derivatives, changes, and original evidence. |
| Relationships and citations | IDs, references, and notes | `relatedWorks` with roles, links, and references | Preserve the original type and qualifier plus the claim's source ID or link. |

German integration has **medium** complexity. Transfer volume and the predominant license help. Additional work centers on nonequivalent events and dates, per-asset attribution, German taxonomy, series, service stability, and release review. Mapping work types directly to functional types or flattening dates into a single year would lose information. The normalized examples show both structures with real records and preserve original texts and missing values. [Normalized examples](normalized-examples.json)

## Expansion scenarios

The two primary collections supply **34,904 A candidates** before diversity limits. The model allows up to eight occurrences of one title, up to 350 for an exact FASY classification, and up to 80 for a flagged Smithsonian family. After these exploratory limits, **29,327** German and **2,513** Smithsonian candidates remain. The simulation rotates all eight subjects in each institution and prioritizes C, B, useful dates, and context. It excludes records without photos and leaves the supplementary samples outside the count.

| Public illustrated objects | NMAH | NASM | Deutsches Museum | B with image | C | No narrative | Distinct titles |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 2,000 | 658 | 342 | 1,000 | 1,895 | 1,291 | 92 | 1,867 |
| 5,000 | 957 | 543 | 3,500 | 4,481 | 1,991 | 373 | 4,683 |
| 10,000 | 1,149 | 601 | 8,250 | 6,379 | 1,991 | 2,507 | 9,316 |
| 25,000 | 1,188 | 612 | 23,200 | 7,794 | 1,991 | 15,072 | 22,806 |

| Primary subject | 2,000 | 5,000 | 10,000 | 25,000 |
| --- | ---: | ---: | ---: | ---: |
| Astronomy and space exploration | 239 | 560 | 1,137 | 1,137 |
| Physics and scientific instruments | 252 | 626 | 1,274 | 3,959 |
| Medicine and biology | 251 | 638 | 1,324 | 3,931 |
| Communication | 252 | 634 | 1,315 | 3,974 |
| Computing and mathematics | 252 | 629 | 1,184 | 3,099 |
| Transport and aviation | 251 | 637 | 1,323 | 3,755 |
| Navigation and timekeeping | 251 | 637 | 1,119 | 1,119 |
| Energy and industry | 252 | 639 | 1,324 | 4,026 |

| Objects | JSONL (MB) | Text (MB) | Tokens · whole record | Tokens · chunks | Vectors · whole record | Vectors · chunks | Float32 at 1,536 dim. (MB) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 2,000 | 5.92 | 4.14 | 1,082,748 | 1,101,827 | 2,000 | 3,126 | 12.29–19.21 |
| 5,000 | 11.53 | 7.49 | 2,057,342 | 2,073,307 | 5,000 | 6,412 | 30.72–39.40 |
| 10,000 | 17.83 | 10.31 | 2,930,598 | 2,946,399 | 10,000 | 11,427 | 61.44–70.21 |
| 25,000 | 31.91 | 14.48 | 4,304,744 | 4,320,545 | 25,000 | 26,427 | 153.60–162.37 |

Byte counts measure normalized JSONL with one image reference and original text per record. Tokens were measured locally using cl100k_base. Selective splitting keeps short records whole. For long narratives it simulates windows of 448 tokens with 64-token overlap and the title as a prefix. Raw storage is vectors × dimensions × four bytes in float32. Float16 halves it and int8 reduces it to a quarter, before scales, indexes, metadata, and other structures. The statistics JSON includes 256, 512, 768, 1,024, and 1,536 dimensions. [Statistics JSON](statistics.json)

**2,000** covers all eight subjects with approximately 94.8% B records and manageable initial attribution and review effort. **5,000** broadens the offering with 89.6% B in the simulation and requires batch editorial review. **10,000** is plausible, with 63.8% B and 25.1% without narrative. Preparation increasingly depends on the relationship between the illustrated record and supplementary sources. **25,000** has enough candidates, with declared visual coverage for every record, 92.8% German records, and 15,072 without narratives. It requires more review of series, URLs, photos, and asset rights. **50,000 and 100,000** exceed the total available before diversity limits.

The 100% visual coverage indicator means one open marker per selected record. It depends on validating delivery and the view. Group B records without photos have a separate retrieval role. The earlier Smithsonian data offers 24,040 B records of this type, and the German census adds 99. Both can add exhibition context while remaining outside the illustrated-object count.

## Multilingual retrieval

Keep the original description, language, field, and source ID. Lexical search misses equivalents such as `microscope` and `Mikroskop`, or `relógio de pêndulo` and `Pendeluhr`, and remains useful for families of IDs, manufacturers, and models. A vocabulary for navigation, filters, and technical terminology can link queries across languages without translating the collection. Multilingual semantic retrieval is technically plausible. Test English, Italian, and Brazilian Portuguese queries against English and German documents, separating results by language pair, subject, and granularity.

The subsequent experiment should measure expected records at the top, evidence quality for each claim, and variety by institution. An important case is retrieving the Zuse with a Portuguese query and finding independent technical context while keeping an IBM-only characteristic tied to the IBM. For exhibitions, compare selection by record and by passage, preserving dates, source names, and roles. Future answers can use the visitor's language and cite the original source. Distributing translations or adapted text from the BY-SA collection must retain provenance and undergo the corresponding license review. Model, dimensions, and architecture remain open.

## Decision

1. **Adopt Deutsches Museum and the Smithsonian as the two pillars.** Starting with 2,000 illustrated objects allows review of per-asset credit, links, view selection, and conflicting dates. Plan 5,000 for the first public expansion, prioritizing computing, automation, microscopy, medical instrumentation, and clocks.
2. **Advance to 10,000 when editorial coverage allows.** Preserve variety within series and reserve A records with brief text for discovery. Use well-documented B records and identified supplementary sources for explanations.
3. **Treat 25,000 as an exploratory scale limit.** The candidates exist and the composition requires substantial review of images, concentration, and context. This size is unsuitable as an initial target.
4. **Include other units by exhibition.** Use the National Postal Museum for postal automation, NMNH for scientific stories about specimens, and Smithsonian Libraries and Archives chiefly for historical evidence. Europeana can fill specific gaps after evaluation of the primary collection.

## Reproduction and integrity

The ignored `.cache/` directory holds the Zenodo TAR and PDF, the LIDO JSONL projection, S3 listings and samples, the API probe result, measurements, `info.json` files reduced to indicators, and small previews. The `dm-records.jsonl` file has one record per line with ID, source XML member, classification, media, and evidence. Results from the previous stage remain in their original directory. Modeling the two institutions reuses the previous local manifest. Without it, the script identifies and runs only the German estimate, or the reader can rebuild the cache using the Stage 3 instructions. [Stage 3](../collection-sizing/REPORT.md)

```bash
cd research/collection-expansion
export UV_CACHE_DIR="$PWD/.cache/uv"
uv pip install --target .cache/deps --python 3.13 'tiktoken==0.12.0' 'pillow==12.0.0'
export PYTHONPATH="$PWD/.cache/deps"
uv run --no-project --python 3.13 python collect.py all
uv run --no-project --python 3.13 python analyze.py all
uv run --no-project --python 3.13 python curate.py --check
uv run --no-project --python 3.13 python scenarios.py
```

Previous API observations are reused from the Stage 3 cache when available. If the public rate limit is reached, collection stops querying the API. Run `curate.py` without `--check` to regenerate the gallery from the local audit without repeating network requests. The tokenizer uses a public vocabulary and counts tokens locally. The structured data, sources and licenses register, selected objects, normalized examples, and gallery are tied to the examined release and verified sample. [Structured data](statistics.json) · [Sources and licenses](sources-and-licenses.json) · [Selected objects](curated-objects.json) · [Normalized examples](normalized-examples.json) · [Gallery](gallery.html)
