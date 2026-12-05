"""Exploratory LIDO census and bounded EDAN comparison."""
import argparse
import hashlib
import json
import re
import sys
import tarfile
import unicodedata
from collections import Counter, defaultdict
from html import unescape
from pathlib import Path
from urllib.parse import urlsplit
from xml.etree import ElementTree as ET

from collect import CACHE, ROOT, PREFIXES, UNITS, write_json

NS = {"l": "http://www.lido-schema.org"}
LIDO = "{http://www.lido-schema.org}"
LANG = "{http://www.w3.org/XML/1998/namespace}lang"
DM_LICENSE = "https://creativecommons.org/licenses/by-sa/4.0/"
WORD = re.compile(r"\b[^\W_]+(?:[-’'][^\W_]+)*\b")
TAG = re.compile(r"<[^>]+>")
THEMES = {
    "astronomia_espaco": ("320", "750"),
    "fisica_instrumentos": ("210", "225", "310", "315", "340", "450"),
    "medicina_biologia": ("200", "215", "595"),
    "comunicacao": ("410", "560", "565", "570"),
    "computacao_matematica": ("415", "420", "422", "425"),
    "transportes_aviacao": ("710", "715", "720", "730", "740"),
    "navegacao_tempo": ("350", "460"),
    "energia_industria": ("220", "230", "270", "430", "440", "510", "520", "525", "530", "540",
                          "550", "580", "615", "620", "630", "640", "810", "815", "820", "910"),
}
CODE_THEME = {code: theme for theme, codes in THEMES.items() for code in codes}
FOCUS = {
    "computadores_digitais": ("computacao_matematica", r"universalrechner|programmierbare rechner|(?:zentral|groß|klein|tisch|heim|mikro)rechner|computer|\bzuse\b|(?:^|\W)422\.0[1-7]|apple [iI1]|personal computer"),
    "calculo": ("computacao_matematica", r"^41[5]\.|rechenschieber|rechenmaschine|rechenwerk|rechentrommel"),
    "microprocessadores": ("computacao_matematica", r"^425\.06\.02\b|mikroprozessor|microprocessor|\bintel\s*(?:4004|8008|808[068])\b"),
    "eletronica": ("computacao_matematica", r"^425\.|transistor|halbleiter|integrierte[rs]? schaltkreis"),
    "automacao": ("energia_industria", r"^440\.|automatisierung|automatisiert|numerische steuerung|automatisch\w* steuerung|industrieroboter|lochbandsteuerung"),
    "robotica": ("energia_industria", r"robot(?:er|ik)|manipulator"),
    "optica_microscopia": ("fisica_instrumentos", r"^315\.|mikroskop|refraktometer|interferometer|spektroskop|polarimeter|mikroskopie"),
    "microscopia": ("fisica_instrumentos", r"^315\.09\.|mikroskop|mikroskopie"),
    "instrumentacao_medica": ("medicina_biologia", r"^595\.|endoskop|stethoskop|röntgengerät|elektrokardiogra|herzschrittmacher|dialysegerät"),
    "eletricidade_magnetismo": ("fisica_instrumentos", r"^310\.06\.|galvanometer|induktions|elektromagnet|voltmeter|magnetometer"),
    "relogios_civis": ("navegacao_tempo", r"^460\.|taschenuhr|armbanduhr|uhrwerk|chronometer|pendeluhr|sonnenuhr"),
    "instrumentos_navegacao": ("navegacao_tempo", r"^720\.10\.|navigation|sextant|astrolab|kompass|oktanten|chronometer|logge|theodolit|kreiselkompass"),
    "fotografia": ("comunicacao", r"^570\.|kamera|fotoapparat|daguerreotyp"),
    "propulsao_motores": ("energia_industria", r"^520\.|antrieb|dampfmaschine|dampfturbine|elektromotor|dieselmotor|verbrennungsmotor|triebwerk"),
}
FOCUS = {key: (theme, re.compile(pattern, re.I)) for key,(theme,pattern) in FOCUS.items()}
CONTEXT_CODES = {"220","230","270","530","540","550","560","565","570","580","620","630","640","810","815","820","910"}
TECH = re.compile(r"maschine|mechanis|geräte?|apparat|instrument|techn[io]|motor|antrieb|verfahren|kamera|"
                  r"objektiv|verschluss|belichtung|fotomet|druckpresse|druckwerk|druckmaschine|drucksatz|drucktype|"
                  r"mikroskop|probe|pumpe|turbin|fernglas|fernrohr|projektor|laterna magica|stativ|lichtbildwerfer|"
                  r"lampen?|transform|wechselstrom|gleichstrom|glühlampe|werkzeug|werkstoffprüfung|schleif|"
                  r"bleisatz|setzmaschine|linotype|rotationspresse|stereoskop|mälz|netz|waage|schreibmaschine|"
                  r"kopier|digitalkamera|schalttafel|schornstein|hydraul|faser|spinn|webstuhl|nadelmaschine|"
                  r"walzwerk|schmelzofen|dampfkessel|lötkolben|frequenz|sicherheitstechnik", re.I)
OFFSCOPE = re.compile(r"spielzeugauto|(?:^|\b)(?:plakat|postkarte|flugblatt|briefmarke|werbeaufkleber|"
                      r"werbebroschüre|medaille|ansichtskarte|sammelbild|porträt|stereofoto|stereofotografie|"
                      r"glasnegativ|visitkarte|visitkartenporträt|glasdia|diapositiv|pressefoto|werbefoto|"
                      r"erinnerungsstück|urkunde|abzeichen)(?:e|en|s)?(?:\b|$)", re.I)
COMPONENT = re.compile(r"\b(?:ersatzteil|einzelteil|bauteil|komponente|knopf|schalter|schraube|platine|"
                       r"blech|gehäuse|fragment|stecker|halterung|zubehör)(?:e|n|s)?\b", re.I)
GENERIC = {"", "unbekannt","ohne titel","objekt","gerät","apparat","modell","bauteil","zubehör",
           "ersatzteil","teil","teile","fragment","muster","probe","kamera","fotos","fotografie","negativ",
           "druckplatte","druckstock","klischee","druckvorlage","waage","uhr","werkzeug"}
MAKER = re.compile(r"herstellung|erfindung|entwicklung|konstruktion|entwurf|design|montage", re.I)
UNKNOWN = re.compile(r"^(?:unbekannt|unbekannte[rn]?|n\.?n\.?|anonym|nicht bekannt|\?)$", re.I)
YEAR = re.compile(r"\b(?:[1-9]\d{3}|\d{1,2}\.\s*(?:jh\.?|jahrhundert))\b", re.I)
HISTORY = re.compile(r"\b(?:erfand|erfunden|entwickelt|patent\w*|entstand|eingeführt|während|geschichte|erstmals|nachfolger|vorgänger)\b", re.I)
PURPOSE = re.compile(r"\b(?:dient\w*|bestimmt|verwendet|eingesetzt|ermöglicht|funktioniert|misst|bedienung|konnte|schaltet|erzeugt)\b", re.I)
TECHNICAL = re.compile(r"\b(?:besteht aus|mechanis\w*|elektroni\w*|schalt\w*|präzis\w*|regelt|druck\w*|"
                       r"mikroprozessor|frequenz|getriebe|überträgt|anzeige|optisch\w*|betrieben|funktions\w*)\b", re.I)
RESTRICT = re.compile(r"\b(?:nc|nd|noncommercial|non-commercial|no derivatives|alle rechte|rights reserved|"
                      r"urheberrechtlich geschützt|in copyright|permission required)\b", re.I)
CC_OPEN = re.compile(r"\bcc\s+by(-sa)?\s+([1-4]\.\d)\b", re.I)
UNEDITED_NOTICE = re.compile(r"hinweis:\s*dieser datensatz wurde vor der veröffentlichung nicht redigiert", re.I)
NOTE = re.compile(r"^(?:inventarnummer|standort|bildnachweis|masse|gewicht|länge|breite|höhe|erfasst am)\s*:", re.I)


def clean(value):
    return " ".join(TAG.sub(" ", unescape(value or "")).split())


def title_key(value):
    return " ".join(WORD.findall(unicodedata.normalize("NFC", value).casefold()))


def node_text(element, path):
    return clean(element.findtext(path, "", NS))


def many(element, path):
    return [clean(node.text) for node in element.findall(path, NS) if clean(node.text)]


def license_marker(credit):
    if RESTRICT.search(credit) or re.search(r"by-[a-z]+-n[cd]|by-n[cd]", credit, re.I):
        return "restricted"
    if re.search(r"\bcc0(?:\s+1\.0)?\b|creativecommons.org/publicdomain/zero/1\.0", credit, re.I):
        return "CC0 1.0"
    if re.search(r"public domain mark(?:\s+1\.0)?|creativecommons.org/publicdomain/mark/1\.0", credit, re.I):
        return "PDM 1.0"
    match = CC_OPEN.search(credit)
    if match:
        return ("CC BY-SA " if match[1] else "CC BY ") + match[2]
    return "unknown"


def open_credit(license_id, credit, holder):
    return license_id in {"CC0 1.0", "PDM 1.0"} or (license_id.startswith("CC BY") and bool(credit and holder))


def media_resource(node):
    credit = node_text(node, "l:rightsResource/l:creditLine")
    holder = node_text(node, "l:rightsResource/l:rightsHolder/l:legalBodyName/l:appellationValue")
    license_id = license_marker(credit)
    uri = node.find("l:resourceRepresentation/l:linkResource", NS)
    if uri is None:
        return None
    address = clean(uri.text)
    if urlsplit(address).scheme not in {"https", "http"}:
        return None
    return {"url":address,"format":uri.get(LIDO+"formatResource"),"type":node_text(node,"l:resourceType/l:term"),
            "credit":credit,"holder":holder,"license":license_id,"open":open_credit(license_id,credit,holder),
            "sort":node.get(LIDO+"sortorder"),"original_dimensions":None}


def classify(classification, title, subjects, context):
    path = classification.split(" ", 1)[0].rstrip(".")
    code = path.split(".")[0]
    primary = CODE_THEME.get(code)
    scopes = [classification, title, *subjects]
    hits = [key for key,(_,pattern) in FOCUS.items() if any(pattern.search(v) for v in scopes)]
    evidence = []
    if not primary:
        return [], None, hits, ["unmapped_fasy"]
    if OFFSCOPE.search(title) or re.search(r"spielzeugautos|erinnerungsstücke",classification,re.I):
        return [], None, hits, ["document_or_generalist_series"]
    if code in CONTEXT_CODES and not TECH.search(" | ".join([title, *subjects])) and not (
            TECH.search(classification) and TECH.search(context[:600])):
        return [], None, hits, ["needs_technical_corroboration"]
    themes = {primary}
    evidence.append("fasy:"+path)
    if code in {"720","740","750"} and "instrumentos_navegacao" in hits:
        themes.add("navegacao_tempo")
    if code in {"422","710"} and any(tag in hits for tag in ("automacao","robotica")):
        themes.add("energia_industria")
    if code in {"740","750"} and "propulsao_motores" in hits:
        themes.add("energia_industria")
    if code in {"425","430","440"} and "eletricidade_magnetismo" in hits:
        themes.add("fisica_instrumentos")
    if code in {"310","315","430"} and re.search(r"röntgengerät|elektrokardiogra", title+" "+classification,re.I):
        themes.add("medicina_biologia")
    if code=="750" and re.search(r"send\w*|empfang\w*|funk\w*|antenne",title+" "+classification,re.I):
        themes.add("comunicacao")
    return sorted(themes),primary,hits,evidence


def parse_lido(record, archive_name):
    meta = record.find("l:descriptiveMetadata",NS)
    admin = record.find("l:administrativeMetadata",NS)
    identification = meta.find("l:objectIdentificationWrap",NS)
    titles = [{"value":clean(x.text),"language":x.get(LANG,meta.get(LANG,"und")),"preferred":x.get(LIDO+"pref")=="preferred"}
              for x in identification.findall("l:titleWrap/l:titleSet/l:appellationValue",NS) if clean(x.text)]
    title = next((v["value"] for v in titles if v["preferred"]),titles[0]["value"] if titles else "")
    classification = node_text(meta,"l:objectClassificationWrap/l:classificationWrap/l:classification/l:term")
    subjects = many(meta,"l:objectRelationWrap/l:subjectWrap/l:subjectSet/l:subject/l:subjectConcept/l:term")
    types = many(meta,"l:objectClassificationWrap/l:objectWorkTypeWrap/l:objectWorkType/l:term")
    notes = []
    notice_present = False
    seen_notes = set()
    for note in identification.findall("l:objectDescriptionWrap/l:objectDescriptionSet",NS):
        for value in note.findall("l:descriptiveNoteValue",NS):
            text = clean(value.text)
            notice = UNEDITED_NOTICE.search(text)
            if notice:
                notice_present = True
                text = text[:notice.start()].strip()
            if text and text.casefold() not in seen_notes and not NOTE.search(text):
                seen_notes.add(text.casefold())
                notes.append({"kind":note.get(LIDO+"type","unspecified"),"value":text,"language":value.get(LANG,meta.get(LANG,"und"))})
    context = "\n".join(n["value"] for n in notes if n["kind"]=="context")
    technical = "\n".join(n["value"] for n in notes if n["kind"]=="techdata")
    actors, dates, materials = [],[],[]
    for event in meta.findall("l:eventWrap/l:eventSet/l:event",NS):
        event_type = node_text(event,"l:eventType/l:term")
        display = node_text(event,"l:eventDate/l:displayDate")
        earliest = node_text(event,"l:eventDate/l:date/l:earliestDate")
        latest = node_text(event,"l:eventDate/l:date/l:latestDate")
        if display or earliest or latest:
            dates.append({"role":event_type,"display":display,"earliest":earliest,"latest":latest})
        for actor in event.findall("l:eventActor/l:actorInRole",NS):
            name = node_text(actor,"l:actor/l:nameActorSet/l:appellationValue")
            if name and not UNKNOWN.fullmatch(name):
                actors.append({"name":name,"role":node_text(actor,"l:roleActor/l:term"),"event":event_type,
                               "ids":[{"source":v.get(LIDO+"source"),"value":clean(v.text)}
                                      for v in actor.findall("l:actor/l:actorID",NS) if clean(v.text)]})
        materials.extend(many(event,"l:eventMaterialsTech/l:materialsTech/l:termMaterialsTech/l:term"))
    relations = [{"id":node_text(r,"l:relatedWork/l:object/l:objectID"),"url":node_text(r,"l:relatedWork/l:object/l:objectWebResource"),
                  "type":node_text(r,"l:relatedWorkRelType/l:term"),"label":node_text(r,"l:relatedWork/l:object/l:objectNote")}
                 for r in meta.findall("l:objectRelationWrap/l:relatedWorksWrap/l:relatedWorkSet",NS)]
    images, assets = {},[]
    for item in admin.findall("l:resourceWrap/l:resourceSet",NS):
        asset = media_resource(item)
        if not asset:
            continue
        assets.append(asset)
        if asset["type"]=="image":
            images[asset["url"]] = asset
    native_id = node_text(record,"l:lidoRecID")
    source = node_text(record,"l:objectPublishedID")
    inventory = node_text(identification,"l:repositoryWrap/l:repositorySet/l:workID")
    record_credit = node_text(admin,"l:recordWrap/l:recordRights/l:creditLine")
    source = re.sub(r"^http://","https://",source)
    themes,primary,focus,evidence = classify(classification,title,subjects,context)
    words = len(WORD.findall(context))
    valid_images = [x for x in images.values() if x["open"]]
    date_useful = any(YEAR.search(" ".join((x["display"],x["earliest"],x["latest"]))) for x in dates)
    maker = any(MAKER.search(a["role"]) for a in actors)
    signals = [k for k,p in (("historical",HISTORY),("purpose",PURPOSE),("technical",TECHNICAL)) if p.search(context)]
    flags = {
        "identity":bool(native_id and inventory and title and urlsplit(source).scheme=="https"),"relevant":bool(themes),
        "unedited_notice":notice_present,"narrative":bool(words),"description_or_techdata":bool(context or technical),"techdata":bool(technical),
        "technical_specifications":bool(technical or "technical" in signals),"date":date_useful,"maker":maker,
        "metadata_open":license_marker(record_credit)=="CC BY-SA 4.0",
        "image_reference":bool(images),"image_open":bool(valid_images),"multi_open":len(valid_images)>1,
        "image_context40":bool(valid_images) and words>=40,"image_context120":bool(valid_images) and words>=120,
        "legacy_first_open_id":bool(valid_images) and "%23" in valid_images[0]["url"],
        "three_d_open":any(a["type"]=="3d" and a["open"] for a in assets),
        "adequate_resolution_explicit":False,"generic_title":title_key(title) in GENERIC,
        "component_without_context":bool(COMPONENT.search(title) and words<40 and not signals),
        "parallel_titles":len({t["language"] for t in titles})>1,
        "parallel_narratives":len({n["language"] for n in notes if n["kind"]=="context"})>1,
        "word_0":not words,"word_1_39":0<words<40,"word_40_119":40<=words<120,"word_120_299":120<=words<300,"word_300_plus":words>=300,
        **{k:k in signals for k in ("historical","purpose","technical")},
    }
    eligible = flags["identity"] and flags["relevant"] and flags["metadata_open"] and not flags["generic_title"]
    flags["A"] = bool(eligible and valid_images and not flags["component_without_context"] and
                      (date_useful or maker or context or technical or types or
                       re.search(r"^\d{3}\.\d", classification)))
    flags["B"] = bool(eligible and not flags["component_without_context"] and (
        (words>=40 and (signals or technical or date_useful or maker)) or (15<=words<40 and signals and (date_useful or maker))))
    flags["B_with_open_image"] = flags["B"] and bool(valid_images)
    flags["B_without_open_image"] = flags["B"] and not valid_images
    flags["C"] = bool(flags["A"] and flags["B"] and words>=120 and signals and sum(map(bool,(date_useful,maker,technical,subjects,materials)))>=2)
    result = {
        "id":native_id,"inventory":inventory,"source":source,"institution":"Deutsches Museum","unit":"Objektsammlung",
        "archive_member":archive_name,"title":title,"titles":titles,"language":meta.get(LANG,"und"),
        "nature":types,"classification":classification,"subjects":subjects,"actors":actors,"dates":dates,
        "materials":list(dict.fromkeys(materials)),"notes":notes,"relations":relations,
        "context_words":words,"unedited_notice":notice_present,"metadata_credit":record_credit,"metadata_license":DM_LICENSE,
        "assets":assets,"themes":themes,"primary":primary,"focus":focus,"classification_evidence":evidence,
        "title_key":title_key(title),"flags":[k for k,v in flags.items() if v],
    }
    return result


def census():
    original = json.loads((CACHE/"zenodo.json").read_text())
    latest = json.loads((CACHE/"latest.json").read_text())
    source = next(item for item in original["files"] if item["key"].endswith(".tar.gz"))
    file = CACHE/"dm.tar.gz"
    with file.open("rb") as f:
        assert hashlib.file_digest(f,"md5").hexdigest()==source["checksum"].split(":")[-1]
    units = {k:Counter() for k in ("raw","relevant")}
    by_theme = {k:Counter() for k in THEMES}
    by_focus = {k:Counter() for k in FOCUS}
    languages, title_languages, narrative_languages, media_license, image_record_licenses = (Counter() for _ in range(5))
    duplicate_title = defaultdict(Counter)
    repeated_context, families, notes_coverage, nature = (Counter() for _ in range(4))
    ids, inventories, urls = set(),set(),set()
    image_refs = Counter()
    files, uncompressed = 0,0
    duplicates = Counter()
    dest = CACHE/"dm-records.jsonl"
    with tarfile.open(file,"r|gz") as archive, dest.with_suffix(".tmp").open("w",encoding="utf-8") as out:
        for member in archive:
            if not member.isfile() or not member.name.endswith(".xml"):
                continue
            files += 1
            uncompressed += member.size
            root = ET.fromstring(archive.extractfile(member).read())
            record = parse_lido(root.find("l:lido",NS),member.name)
            immutable = record["id"]
            if immutable in ids:
                duplicates["id"] += 1
                continue
            ids.add(immutable)
            for value, seen, key in ((record["inventory"],inventories,"inventory"),(record["source"],urls,"source")):
                if value in seen:
                    duplicates[key] += 1
                seen.add(value)
            out.write(json.dumps(record,ensure_ascii=False,separators=(",",":"))+"\n")
            flags = record["flags"]
            units["raw"].update(["records",*flags])
            languages[record["language"]] += 1
            title_languages.update({t["language"] for t in record["titles"]})
            narrative_languages.update({n["language"] for n in record["notes"] if n["kind"]=="context"})
            media_license.update((a["type"],a["license"]) for a in record["assets"])
            image_record_licenses.update({a["license"] for a in record["assets"] if a["type"]=="image"})
            if "A" in flags:
                image_refs.update({a["url"] for a in record["assets"] if a["type"]=="image" and a["open"]})
            if "relevant" not in flags:
                continue
            units["relevant"].update(["records",*flags])
            for theme in record["themes"]:
                by_theme[theme].update(["records",*flags])
            for focus in record["focus"]:
                by_focus[focus].update(["records",*flags])
            for group in ("relevant","A","B","C"):
                if group in flags:
                    duplicate_title[group][record["title_key"]] += 1
            if "narrative" in flags:
                repeated_context[hashlib.blake2s(" ".join(n["value"] for n in record["notes"] if n["kind"]=="context").casefold().encode(),digest_size=12).hexdigest()] += 1
            if "A" in flags:
                families[record["classification"]] += 1
                nature.update(record["nature"] or ["not_declared"])
                notes_coverage.update({n["kind"] for n in record["notes"]})
    dest.with_suffix(".tmp").replace(dest)
    for count in (*units.values(),*by_theme.values()):
        assert sum(count[k] for k in ("word_0","word_1_39","word_40_119","word_120_299","word_300_plus"))==count["records"]
        assert count["C"] <= min(count["A"], count["B_with_open_image"])
        assert count["B_with_open_image"] + count["B_without_open_image"] == count["B"]
    assert files==len(ids)+duplicates["id"]
    repeat = {group:{"groups":sum(n>1 for n in counts.values()),"records_in_groups":sum(n for n in counts.values() if n>1),
                      "top":counts.most_common(12)} for group,counts in duplicate_title.items()}
    return {"release":{"id":original["id"],"latest_verified_id":latest["id"],"version":original["metadata"]["version"],
                       "published":original["metadata"]["publication_date"],"record_url":original["links"]["self_html"],
                       "doi":original["links"]["doi"],"bytes_archive":source["size"],"md5":source["checksum"].split(":")[-1],
                       "files":files,"xml_payload_bytes":uncompressed,"duplicates":dict(duplicates)},
            "totals":units,"themes_multilabel":by_theme,"focus_multilabel":by_focus,
            "object_languages_descriptive_metadata":languages,"title_languages_declared_or_inherited":title_languages,
            "narrative_languages_declared_or_inherited":narrative_languages,
            "media_asset_counts_by_type_and_license":{"|".join(k):v for k,v in media_license.items()},
            "image_record_counts_by_license":image_record_licenses,
            "diversity":{"title_repetition":repeat,"A_classifications":families.most_common(18),"A_nature":nature,
                         "A_note_type_presence":notes_coverage,
                         "A_shared_images":{"ids":sum(n>1 for n in image_refs.values()),
                                            "occurrences":sum(n for n in image_refs.values() if n>1),
                                            "top":image_refs.most_common(10)},
                         "same_context_groups":sum(n>1 for n in repeated_context.values()),
                         "records_in_same_context_groups":sum(n for n in repeated_context.values() if n>1)}}


def smithsonian():
    # Use the stage 3 parser to keep word and media-rights proxies comparable.
    sys.dont_write_bytecode = True
    sys.path.insert(0,str(ROOT.parent/"smithsonian"))
    from explore import description, fields, source_links, rights, images
    sources = {}
    manifest = CACHE/"si-records.jsonl"
    with manifest.open("w",encoding="utf-8") as output:
        for unit in UNITS:
            base = CACHE/"si"
            listing = json.loads((base/f"{unit}-listing.json").read_text())
            selected = [x for x in listing if Path(x["key"]).stem in PREFIXES]
            probes = {p.stem[4:]:json.loads(p.read_text()) for p in base.glob(f"api-{unit}-*.json")}
            sample = {}
            for entry in selected:
                file = base/f"{unit}-{Path(entry['key']).stem}.jsonl"
                with file.open("rb") as f:
                    assert hashlib.file_digest(f,"md5").hexdigest()==entry["etag"]
                with file.open("rb") as f:
                    for raw in f:
                        item = json.loads(raw)
                        key = tuple(fields(item))[2].get("record_ID") or item["id"]
                        if key in sample:
                            continue
                        sample[key] = (item,"s3")
            previous_api = {
                "npm":"NPM-automation","sil":"SIL-science","nmnhminsci":"NMNHMINSCI-meteorites",
            }.get(unit)
            previous_path = ROOT.parent/"collection-sizing"/".cache"/"api"/f"{previous_api}.json"
            if previous_api and previous_path.exists():
                raw_probe = json.loads(previous_path.read_text())
                prior = json.loads((ROOT.parent/"collection-sizing"/"statistics.json").read_text())
                prior_query = prior["smithsonian_api_and_direct_checks"]["search"][previous_api]["query"]
                probes["reused_stage_3_"+previous_api] = {"query":prior_query,"http":200,"response":raw_probe["response"]}
            api_rows = {}
            for name,probe in probes.items():
                for item in (probe.get("response") or {}).get("rows",[]):
                    k = tuple(fields(item))[2].get("record_ID") or item["id"]
                    api_rows[k] = (item, name)
            def process(rows):
                counts = Counter()
                for key,(item,origin) in rows.items():
                    free, structured, descriptive = fields(item)
                    notes = description(item)
                    words = len(WORD.findall(" ".join(notes)))
                    photos = [a for a in images(item) if rights(a)=="CC0"]
                    datasets = {
                        "npm":r"letter sort|sorting machine|transorma|optical character|mail process|postal automation|mail wagon|railway post office|mail truck|postage meter|cancel(?:ing|ling) machine|pneumatic tube",
                        "sil":r"astronom|micrographia|microscop|galilei|vesalius|principia|natural philosoph|huygens|optics|scientific instrument|natural history|mechanic|electric|telegraph",
                        "nmnhminsci":r"orgueil|allende|alh 84001|hoba|ahnighito|acasta|type specimen|smithsonite|uvalde core|martian|lunar meteorite|meteorite fall",
                        "nmnhpaleo":r"burgess shale|tiktaalik|stegosaurus|holotype|type specimen|osmen\w* marsh|mary anning",
                    }
                    texts=[item.get("title",""),*structured.get("topic",[]),*structured.get("object_type",[])]
                    hit=bool(re.search(datasets[unit]," ".join(texts)+" "+" ".join(notes)[:1000],re.I))
                    counts.update(["records"] + (["image_cc0"] if photos else []) + (["narrative40"] if words>=40 else []) +
                                  (["targeted_hit"] if hit else [])+ (["targeted_hit_image_cc0"] if hit and photos else [])+
                                  (["targeted_hit_image_narrative40"] if hit and photos and words>=40 else []))
                    if origin != "s3" or (hit and photos):
                        output.write(json.dumps({"id":key,"unit":unit,"title":item.get("title"),"source":source_links(item),
                                                 "images":photos,"narrative_words":words,"notes":notes,"probe":origin,"hit":hit,
                                                 "names":free.get("name",[]),"dates":free.get("date",[]),
                                                 "metadata_access":(descriptive.get("metadata_usage") or {}).get("access")},
                                                ensure_ascii=False,separators=(",",":"))+"\n")
                return counts
            sources[unit]={"s3_objects":len(listing),"s3_bytes":sum(x["bytes"] for x in listing),
                           "s3_modified_days":sorted({x["modified"][:10] for x in listing}),
                           "sample_shards":selected,"sample_s3_metrics":process(sample),"returned_api_unique_metrics":process(api_rows),
                           "query_results":{k:{"query":v["query"],"http":v.get("http"),
                                               "index_count":(v.get("response") or {}).get("rowCount"),
                                               "rows_returned":len((v.get("response") or {}).get("rows",[]))}
                                            for k,v in probes.items()}}
    return sources


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source",choices=("dm","si","all"))
    args=parser.parse_args()
    if args.source in ("all","dm"):
        result = census()
        write_json(CACHE/"dm-stats.json",result)
        print(result["totals"],flush=True)
    if args.source in ("all","si"):
        result=smithsonian()
        write_json(CACHE/"si-stats.json",result)
        print({k:v["sample_s3_metrics"] for k,v in result.items()},flush=True)


if __name__=="__main__":
    main()
