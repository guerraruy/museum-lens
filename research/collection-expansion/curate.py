"""Verify a bounded image sample, then render the static editorial gallery."""
import argparse
import hashlib
import html
import io
import json
import re
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import quote

from collect import CACHE, ROOT, request, write_json

DM = "Deutsches Museum"
CCBYSA = "https://creativecommons.org/licenses/by-sa/4.0/"
CC0 = "https://creativecommons.org/publicdomain/zero/1.0/"
PHOTOS = CACHE/"previews"
THEMES = dict(zip(
    ("astronomia_espaco","fisica_instrumentos","medicina_biologia","comunicacao","computacao_matematica",
     "transportes_aviacao","navegacao_tempo","energia_industria"),
    ("Astronomia e exploração espacial","Física e instrumentos científicos","Medicina e biologia","Comunicação",
     "Computação e matemática","Transportes e aviação","Navegação e medição do tempo","Energia e indústria")))
PLAN = {
    "1980-39":("computacao_matematica","Computador Zuse Z 22 com tambor magnético e memória de núcleos de ferrite.","Abre uma comparação sobre como computadores iniciais armazenavam dados."),
    "1987-84":("computacao_matematica","Sistema IBM 650 catalogado em quatro partes.","Permite comparar um computador de grande porte com o Zuse e com máquinas pessoais."),
    "1996-322":("computacao_matematica","Apple Macintosh 512K, catalogado como conjunto de duas partes.","Coloca a computação pessoal ao lado dos sistemas de grande porte."),
    "1987-281":("computacao_matematica","Computador pessoal Commodore PET 2001.","Diferencia os formatos de interface e gabinete na história do computador pessoal."),
    "1989-173T1":("computacao_matematica","Microprocessador Intel 4004 de quatro bits.","A ampliação mostra o circuito do chip. Uma segunda vista ajudaria a mostrar a escala do encapsulamento."),
    "1999-81":("computacao_matematica","Sistema de desenvolvimento para o Intel 4004.","Mostra a infraestrutura necessária para desenvolver sistemas em torno de um chip."),
    "1993-412":("computacao_matematica","Calculadora eletrônica de bolso Commodore Minuteman MM 3 S.","Liga a redução de escala da eletrônica às tecnologias de cálculo cotidiano."),
    "1998-334":("energia_industria","Robô industrial KUKA de braço articulado.","Mostra a forma e a escala da robótica industrial complementando peças menores de controle."),
    "1988-119T1":("energia_industria","Robô industrial P&P ROB 3, exemplar nº 1370.","A vista de conjunto mostra os dois robôs da série. O identificador da ficha é do exemplar nº 1370."),
    "2006-206":("energia_industria","Modelo de linha de montagem de Konrad Zuse.","Relaciona o projeto de sistemas de computação à automação de processos."),
    "1992-715":("energia_industria","Fresadora de engrenagens para sextantes.","Relaciona a precisão de navegação à fabricação dos mecanismos de ajuste."),
    "2089":("energia_industria","Modelo de máquina a vapor de Watt, catalogado entre 1790 e 1792.","Apresenta um artefato de engenharia mecânica cuja função se lê pela forma."),
    "1993-432":("fisica_instrumentos","Réplica de um primeiro microscópio de tunelamento de varredura da IBM.","Mostra como a investigação da superfície dos materiais ultrapassou os instrumentos ópticos."),
    "1983-584":("fisica_instrumentos","Microscópio fotográfico Ultraphot de Carl Zeiss.","Liga observação microscópica ao registro fotográfico."),
    "17553":("fisica_instrumentos","Galvanômetro do tipo Deprez–d’Arsonval.","Permite comparar instrumentos de medição elétrica e suas soluções de leitura."),
    "1":("fisica_instrumentos","Termômetro de mercúrio graduado pela escala Réaumur.","A ficha relaciona expansão térmica e história das escalas de temperatura."),
    "1989-417":("medicina_biologia","Réplica do primeiro marca-passo implantável, associado ao protótipo de 1958.","Documenta uma mudança da instrumentação cardíaca para dispositivos implantáveis."),
    "1984-586":("medicina_biologia","Sistema de endoscopia catalogado em onze partes.","Mostra o conjunto de instrumentação, complementando peças isoladas."),
    "10112":("medicina_biologia","Galvanômetro de corda do tipo Einthoven.","Liga medição elétrica à instrumentação histórica da atividade cardíaca."),
    "1983-358":("comunicacao","Câmera de pequeno formato Leica I, modelo A.","Relaciona a câmera compacta à consolidação do formato de 35 mm."),
    "2840":("comunicacao","Réplica de telégrafo atribuído a Samuel Morse; a ficha distingue as datas.","Complementa o acervo americano por mostrar uma forma diferente de demonstração e preservação do telégrafo."),
    "1980-129":("navegacao_tempo","Sextante Cary com horizonte artificial.","O horizonte artificial distingue este exemplar dos instrumentos marítimos mais comuns."),
    "1982-375":("navegacao_tempo","Cronômetro marinho de A. Lange & Söhne.","Ajuda a contar a relação entre relógios de precisão e navegação."),
    "14654":("navegacao_tempo","Modelo de funcionamento de um turbilhão com escapamento de cronômetro.","Torna visíveis mecanismos que normalmente ficam dentro do relógio."),
    "3932":("astronomia_espaco","Montagem equatorial com telescópio de Utzschneider e Fraunhofer.","Mostra um arranjo instrumental de observação terrestre do céu."),
    "2004-718":("astronomia_espaco","Telescópio espacial CRISTA.","Acrescenta um exemplo de instrumentação de observação em missão espacial."),
    "1986-231":("transportes_aviacao","Sextante periscópico catalogado como equipamento aeronáutico.","Mostra como a navegação astronômica foi adaptada a instrumentos de voo."),
}
SI_PLAN={
    "npm_1993.2038.2.1":("comunicacao","Máquina de franquear correspondência de mesa Touchamatic.","Documenta a mecanização do preparo postal."),
    "npm_1992.2002.121":("energia_industria","Placa da máquina de triagem postal Transorma.","Mostra um artefato da automação postal; a narrativa da ficha explica o equipamento ao qual a placa pertencia."),
    "nmnhmineralsciences_1042043":("astronomia_espaco","Exemplar do meteorito carbonáceo de Orgueil.","Pode apoiar uma exposição sobre o estudo de materiais extraterrestres com uma fonte científica complementar."),
    "nmnhpaleobiology_3393352":("medicina_biologia","Espécime catalogado de Eriptychius americanus.","Representa material de pesquisa paleontológica com proveniência. A ficha de espécime pode ser combinada com contexto científico independente."),
}


def rows(path):
    with path.open() as stream:
        return (list(map(json.loads,stream)))


def upload_name(identifier):
    return re.sub(r"[^a-zA-Z0-9._-]+","_",identifier)


def probe(url, cap):
    try:
        with request(url,timeout=9) as reply:
            data=reply.read(cap+1)
            context={"status":reply.status,"resolved":reply.url,"content_type":reply.headers.get("Content-Type"),
                     "cors":reply.headers.get("Access-Control-Allow-Origin"),"bytes":min(len(data),cap)}
            return context, data if len(data)<=cap else b""
    except HTTPError as e:
        return {"status":e.code,"content_type":e.headers.get("Content-Type")},b""
    except (OSError,URLError) as e:
        return {"status":None,"error":str(e)},b""


def dm_service(asset):
    return asset["url"].replace("/id/","/iiif/3/",1)


def image_url_dm(asset):
    return dm_service(asset)+"/full/!760,680/0/default.jpg"


def image_url_si(asset):
    ids_id=asset.get("idsId")
    url="https://ids.si.edu/ids/deliveryService?id="+quote(ids_id,safe="")+"&max=720" if ids_id else (
        asset.get("content") or asset.get("thumbnail"))
    return url


def photo_test(identifier, url):
    from PIL import Image
    path = PHOTOS/(upload_name(identifier)+".jpg")
    result, body = probe(url,2_000_000)
    if body and result.get("status")==200:
        try:
            with Image.open(io.BytesIO(body)) as image:
                image.load()
                result["width"],result["height"]=image.size
                preview=image.convert("RGB")
                preview.thumbnail((310,235))
                preview.save(path)
        except OSError as error:
            result["decode_error"]=str(error)
    return {**result,"url":url}


def test_should_stop(result):
    return result.get("status")==429 or any(a.get("status")==429 for a in result.get("tries",[]))


def verify_dm(record):
    images=[a for a in record["assets"] if a["type"]=="image" and a["open"]]
    tries=[]
    for a in images[:2]:
        check=photo_test("dm-"+record["inventory"],image_url_dm(a))
        tries.append(check)
        if check.get("width"):
            return {"inventory":record["inventory"],"id":record["id"],"asset":a,"image":check,"tries":tries}
        if check.get("status")==429:
            break
    return {"inventory":record["inventory"],"id":record["id"],"tries":tries}


def verify_si(record):
    if not record["images"]:
        return {"id":record["id"],"tries":[]}
    a=record["images"][0]
    check=photo_test(record["id"],image_url_si(a))
    return {"id":record["id"],"asset":a,"image":check,"tries":[check]}


def info_job(entry):
    inventory, theme, asset = entry
    uri=dm_service(asset)+"/info.json"
    result, body=probe(uri,200_000)
    info={}
    if body and result.get("status")==200:
        try:
            raw=json.loads(body)
            info={k:raw.get(k) for k in ("width","height","profile","rights","license","requiredStatement")}
        except (ValueError,TypeError):
            result["parse_error"]=True
    return {"inventory":inventory,"theme":theme,"url":uri,"snapshot_credit":asset["credit"],**result,**info}


def bounded_map(fn, jobs, workers=4):
    results=[]
    jobs=list(jobs)
    with ThreadPoolExecutor(workers) as executor:
        for i in range(0,len(jobs),workers):
            batch=list(executor.map(fn,jobs[i:i+workers]))
            results.extend(batch)
            if any(map(test_should_stop,batch)):
                break
    return results


def check_pages(dm_map, si_map):
    jobs=[(i,dm_map[i]["source"]) for i in ("1983-358","1987-84","14654","2004-718") if i in dm_map]
    for id in ("npm_1992.2002.121","nmnhmineralsciences_1042043"):
        if id in si_map:
            jobs.append((id,"https://www.si.edu/object/"+id))
    def verify(pair):
        key,url=pair
        result,body=probe(url,380_000)
        return {"id":key,"url":url,**result,"mentions_id":key.casefold().encode() in body.lower()}
    return bounded_map(verify,jobs,3)


def checks(dm_map, si_map):
    PHOTOS.mkdir(exist_ok=True)
    by_theme=defaultdict(list)
    for r in dm_map.values():
        if "A" in r["flags"]:
            a=next(x for x in r["assets"] if x["type"]=="image" and x["open"])
            by_theme[r["primary"]].append((r["inventory"],r["primary"],a))
    info=[]
    for t,values in by_theme.items():
        rank=sorted(values,key=lambda v:hashlib.blake2s(("museumlens-census-audit:"+v[0]).encode()).digest())
        info.extend(rank[:4])
    result={"german_gallery_probes":bounded_map(verify_dm,[dm_map[i] for i in PLAN if i in dm_map]),
            "smithsonian_gallery_probes":bounded_map(verify_si,[si_map[i] for i in SI_PLAN if i in si_map]),
            "german_iiif_stratified":bounded_map(info_job,info),
            "records":check_pages(dm_map,si_map)}
    write_json(CACHE/"image-checks.json",result)
    return result


def display_date(dates, fallback="Data não informada"):
    return " / ".join(dict.fromkeys(x.get("display") or x.get("content","") for x in dates if x.get("display") or x.get("content"))) or fallback


def build_curated(audit, dm_map, si_map):
    curated=[]
    for item in audit["german_gallery_probes"]:
        if not item.get("image",{}).get("width"):
            continue
        r=dm_map[item["inventory"]]
        a=item["asset"]
        theme,desc,reason=PLAN[r["inventory"]]
        links={"original":r["source"],"catalogue":f"https://digital.deutsches-museum.de/de/digital-catalogue/collection-object/{quote(r['inventory'],safe='-')}/"}
        date=display_date(r["dates"])
        if r["inventory"]=="1996-322":
            date = "1983 (ficha) · modelo lançado em 1984"
        if r["inventory"] in {"1989-417","1993-432"}:
            date += " · data histórica indicada na ficha da réplica"
        curated.append({"id":"dm:"+r["id"],"original_id":r["id"],"inventory":r["inventory"],"title":r["title"],
                        "institution":DM,"unit":"Objektsammlung","date":date,"language":"de",
                        "theme":THEMES[theme],"summary_pt_br":desc,"selection_reason_pt_br":reason,
                        "source":links["original"],"canonical_catalogue":links["catalogue"],"nature":r["nature"],
                        "image":{"asset_id":a["url"],"url":item["image"]["url"],"license_id":a["license"],
                                 "license_url":CCBYSA,"credit":a["credit"],"rights_holder":a["holder"],
                                 "changes":"Derivada IIIF de tamanho reduzido, sem recorte.",
                                 "width":item["image"]["width"],"height":item["image"]["height"]},
                        "rights_evidence":{"doi":"https://doi.org/10.5281/zenodo.23390321","member":r["archive_member"],
                                           "field":"administrativeMetadata/resourceWrap/resourceSet/rightsResource/creditLine"},
                        "quality_groups":[f for f in ("A","B","C") if f in r["flags"]],
                        **({"editorial_source":"https://support.apple.com/en-us/112187"} if r["inventory"]=="1996-322" else {})})
    for item in audit["smithsonian_gallery_probes"]:
        if not item.get("image",{}).get("width"):
            continue
        r=si_map[item["id"]]
        theme,desc,reason=SI_PLAN[item["id"]]
        a=item["asset"]
        unit={"npm":"National Postal Museum","nmnhminsci":"National Museum of Natural History",
              "nmnhpaleo":"National Museum of Natural History"}[r["unit"]]
        curated.append({"id":"si:"+r["id"],"original_id":r["id"],"title":r["title"],
                        "institution":"Smithsonian Institution","unit":unit,"date":display_date(r["dates"]),
                        "language":"en","theme":THEMES[theme],"summary_pt_br":desc,"selection_reason_pt_br":reason,
                        "source":r["source"]["record_link_field"] or r["source"]["ark"] or "https://www.si.edu/object/"+r["id"],
                        "canonical_catalogue":("https://postalmuseum.si.edu/collections/object-spotlight/transorma-mail-sorting-machine-sign"
                                               if r["id"]=="npm_1992.2002.121" else "https://www.si.edu/object/"+r["id"]),
                        "image":{"asset_id":a.get("idsId") or a.get("id"),"url":item["image"]["url"],"license_id":"CC0 1.0",
                                 "license_url":CC0,"credit":f"{unit}, Smithsonian Institution","rights_holder":None,
                                 "changes":"Derivada IDS de tamanho reduzido, sem recorte.",
                                 "width":item["image"]["width"],"height":item["image"]["height"]},
                        "rights_evidence":{"channel":r["probe"],"field":"descriptiveNonRepeating/online_media/media/usage/access",
                                           "value":a["usage"]["access"]},
                        "quality_groups":[]})
    write_json(ROOT/"curated-objects.json",{"collection":"MuseumLens AI — candidatos adicionais",
        "adapted_DM_catalogue_metadata":{"credit":"Deutsches Museum, Deutsches Museum Object Collection Metadata, 2026Q2",
                                        "doi":"https://doi.org/10.5281/zenodo.23390321","license_url":CCBYSA,
                                        "changes":"Campos selecionados, normalizados e agrupados; comentários editoriais identificados à parte."},
        "records":curated})
    return curated


def normalized_examples(curation,dm_map,si_map):
    output=[]
    choices = {"1987-84","1983-358","1993-432"}
    for row in ([x for x in curation if x.get("inventory") in choices]+[x for x in curation if x["id"].startswith("si:")][:2]):
        shared={key:row[key] for key in ("id","original_id","title","institution","unit","language","date","theme","source","image","rights_evidence")}
        if row["id"].startswith("dm:"):
            r=dm_map[row["inventory"]]
            shared.update({"local_identifier":r["inventory"],"alternate_titles":r["titles"],
                           "classification_original":r["classification"],"nature_original":r["nature"],
                           "events":{"dates":r["dates"],"actors":r["actors"]},"materials_original":r["materials"],
                           "relations":r["relations"],"record_license":{"id":"CC BY-SA 4.0","url":CCBYSA,
                                                                        "credit":DM+" · LIDO 2026Q2",
                                                                        "changes":"Campos selecionados, normalizados e agrupados; sem tradução."},
                           "evidence":[{"kind":n["kind"],"language":n["language"],"text_original":n["value"]}
                                       for n in r["notes"][:2]]})
        else:
            r=si_map[row["original_id"]]
            shared.update({"events":{"dates":r["dates"],"actors":r["names"]},
                           "record_license":{"id":r["metadata_access"],"url":CC0},
                           "evidence":[{"kind":"EDAN notes","language":"en","text_original":n} for n in r["notes"][:2]]})
        output.append(shared)
    write_json(ROOT/"normalized-examples.json",{"status":"proposta exploratória; ausências preservadas",
        "adapted_DM_metadata_license":CCBYSA,"DM_source_doi":"https://doi.org/10.5281/zenodo.23390321",
        "schema_examples":output})


def render_gallery(curated):
    e=html.escape
    def card(r):
        a=r["image"]
        display_credit = a["credit"].removesuffix(", "+a["license_id"])
        return f"""    <article>
      <a class="image" href="{e(a['url'])}"><img src="{e(a['url'])}" alt="{e(r['title'])}" loading="lazy"
        referrerpolicy="no-referrer" width="{a['width']}" height="{a['height']}"></a>
      <div class="info"><p class="category">{e(r['theme'])}</p>
      <h2 lang="{e(r['language'])}">{e(r['title'])}</h2>
      <p class="context">{e(r['unit'] if r['institution']!='Deutsches Museum' else r['institution'])} · {e(r['date'])}</p>
      <p>{e(r['summary_pt_br'])}</p>
      <p class="credit">{e(display_credit)} · <a href="{e(a['license_url'])}">{e(a['license_id'])}</a><br>{e(a['changes'])}</p>
      <a class="record" href="{e(r['canonical_catalogue'])}">Ficha de origem <span aria-hidden="true">↗</span></a></div>
    </article>"""
    document="""<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>MuseumLens AI — Ampliação do acervo visual</title>
<style>
  :root { color-scheme: light; font-family: system-ui, sans-serif; color: #202827; background: #f5f4ef; }
  * { box-sizing: border-box; }
  body { margin: 0; }
  header, main { width: min(1280px, calc(100% - 3rem)); margin: auto; }
  header { padding: clamp(2.5rem, 7vw, 6rem) 0 2rem; border-bottom: 1px solid #c9c8bc; }
  h1 { font-family: Georgia, serif; font-weight: 400; font-size: clamp(2.25rem, 5vw, 4.4rem); margin: 0 0 .85rem; letter-spacing: -.05em; }
  header p { color: #4a5754; margin: 0; max-width: 62ch; }
  main { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 275px), 1fr)); gap: 1.25rem; padding: 2rem 0 4rem; }
  article { background: #fff; border: 1px solid #d5d8ce; display: flex; flex-direction: column; min-width: 0; }
  .image { background: #e8e8df; display: flex; align-items: center; justify-content: center; aspect-ratio: 4 / 3; }
  img { object-fit: contain; width: 100%; height: 100%; padding: 8px; }
  .info { padding: 1.15rem; display: flex; flex-direction: column; flex: 1; }
  .category { font-size: .75rem; text-transform: uppercase; letter-spacing: .08em; color: #395c4b; font-weight: 700; }
  h2 { font: 400 1.35rem / 1.2 Georgia, serif; margin: .25rem 0 .4rem; overflow-wrap: anywhere; }
  p { line-height: 1.5; margin: .35rem 0 .75rem; }
  .context, .credit { font-size: .8rem; color: #495954; }
  .credit { margin-top: auto; }
  a { color: #204e48; text-underline-offset: .17em; }
  .record { font-size: .84rem; }
  footer { width: min(1280px, calc(100% - 3rem)); margin: 0 auto; padding: 1.5rem 0 2.5rem; border-top: 1px solid #c9c8bc; font-size: .85rem; }
</style>
</head>
<body>
<header><h1>Ampliação do acervo visual</h1>
<p>Objetos do Deutsches Museum e do Smithsonian selecionados para a investigação do MuseumLens AI.</p></header>
<main>
"""
    (ROOT/"gallery.html").write_text(document+"\n".join(map(card,curated))+"""
</main>
<footer>Metadados alemães selecionados e normalizados de <a href="https://doi.org/10.5281/zenodo.23390321">Deutsches Museum Object Collection Metadata, 2026Q2</a>, <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.</footer>
</body>
</html>
""",encoding="utf-8")


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check",action="store_true",help="Run the small remote media and catalogue sample")
    args=parser.parse_args()
    dm_map={r["inventory"]:r for r in rows(CACHE/"dm-records.jsonl")}
    si_map={r["id"]:r for r in rows(CACHE/"si-records.jsonl")}
    audit=checks(dm_map,si_map) if args.check else json.loads((CACHE/"image-checks.json").read_text())
    curated=build_curated(audit,dm_map,si_map)
    normalized_examples(curated,dm_map,si_map)
    render_gallery(curated)
    print(Counter(r["institution"] for r in curated),flush=True)


if __name__=="__main__":
    main()
