"""Prepare the launch increment from the retained release and local museum projections."""
import argparse
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor
from itertools import islice
import os
from pathlib import Path
import re
import sqlite3

from add_evidence import HOSTS as SOURCE_HOSTS, substantive
from expand import (
    MANIFEST, REPRESENTATION, apply_translation, catalog_date, nature_of, prepared_media,
    read_photo, screen_photo, sources_for,
)
from paid_prepare import (
    RATES, Ledger, ceiling, grouped_embedding_jobs, job_key, money, presentation_identity,
    require_pilot_review, run_translations, translation_job,
)
from prepare_sample import (
    EVALUATION, LOCALES, THEMES, WORK, embedding, encode, json_lines, normalize, parts,
    licensed_url, read, require, search_term, sha, write,
)
from prepare import INPUTS, SIZING, eligible, normalize as evaluation_entry

BASE = WORK / 'discovery.json'
LAUNCH = WORK / 'launch'
SCREENING = LAUNCH / 'screened.json'
EXCLUSIONS = LAUNCH / 'excluded.json'
RELEASE = WORK / 'launch.json'
PREVIEW = WORK / 'launch-preview.json'
REVIEWED_EVIDENCE = Path(__file__).with_name('launch-evidence.json')
AMENDMENTS = Path(__file__).with_name('launch-overrides.json')
EVIDENCE_CACHE = EVALUATION / '.cache/embeddings.sqlite'
LEDGER = WORK / 'preparation-ledger.sqlite'
# The order follows the product taxonomy. Navigation and space receive more
# German material to widen chronology where the US pool is already narrow.
ADDITIONS = {'si': (22, 53, 90, 75, 96, 59, 27, 90),
             'dm': (310, 307, 310, 320, 327, 260, 350, 330)}


def candidates(museum, base):
    seen = {item['source_key'] for item in base['records']} | set(base['exclusions'])
    supply = {theme: row['total']['A'] for theme, row in read(SIZING / 'statistics.json')['themes'].items()}
    groups = defaultdict(list)
    for row in json_lines(INPUTS[museum]):
        candidate = eligible(row, museum, supply, seen)
        if candidate and candidate[1] == 'visual':
            groups[candidate[2]].append((candidate, row))
    for rows in groups.values():
        rows.sort(key=lambda pair: (
            -min(pair[0][3], 180), 'C' not in pair[1]['flags'],
            not pair[1]['dates'], pair[0][0],
        ))
    return groups


def screen_museum(museum, base):
    groups = candidates(museum, base)
    old = [item for item in base['records'] if item['source_key'].startswith(museum + ':')]
    used_urls = {asset['asset']['original_url'] for item in old for asset in item['media']}
    used_checksums = {checksum for item in old for asset in item['media']
                      if (checksum := asset['asset']['license_evidence'].get('input_sha256'))}
    titles = Counter(item['revision']['original_fields']['projection']['title_key']
                     for item in old if item['entry']['role'] == 'visual')
    series = Counter(
        item['entry']['series'] if museum == 'dm' else item['revision']['original_fields']['projection'].get('series')
        for item in old if item['entry']['role'] == 'visual'
    )
    accepted, excluded = [], {}

    def download(pair):
        candidate, row = pair
        entry, _ = evaluation_entry(row, museum, candidate)
        try:
            photo = screen_photo(entry, row)
            if photo['url'] in used_urls:
                raise ValueError('Photograph already assigned to another exhibited record')
            local = read_photo(museum, photo)
            return {'entry': entry, 'photo': photo, 'local': local}, None
        except ValueError as error:
            return None, str(error)

    with ThreadPoolExecutor(max_workers=8) as pool:
        for (theme, target) in zip(THEMES, ADDITIONS[museum], strict=True):
            queue = iter(groups[theme])
            admitted = 0
            while admitted < target:
                batch = list(islice(queue, min(32, target - admitted)))
                if not batch:
                    break
                work = []
                for candidate, row in batch:
                    key, _, _, _, family, title = candidate
                    if museum == 'si':
                        family = row.get('series')
                    if titles[title] >= 5 or (family and series[family] >= 105):
                        excluded[key] = 'Repeated catalog title or concentrated collection series'
                    else:
                        work.append((candidate, row))
                for (candidate, row), (photo, error) in zip(work, pool.map(download, work), strict=True):
                    key, _, _, _, family, title = candidate
                    if museum == 'si':
                        family = row.get('series')
                    if error:
                        excluded[key] = error
                        continue
                    url = photo['photo']['url']
                    checksum = photo['local']['sha256']
                    if titles[title] >= 5 or (family and series[family] >= 105):
                        excluded[key] = 'Repeated catalog title or concentrated collection series'
                    elif url in used_urls or checksum in used_checksums:
                        excluded[key] = 'Photograph already assigned to another exhibited record'
                    else:
                        titles[title] += 1
                        series[family] += 1
                        used_urls.add(url)
                        used_checksums.add(checksum)
                        accepted.append(photo)
                        admitted += 1
                if admitted and admitted // 100 != (admitted - len(work)) // 100:
                    print(f'{museum} {theme}: {admitted}/{target} photos selected', flush=True)
            print(f'{museum} {theme}: selected {admitted}/{target} photos', flush=True)
    return accepted, excluded


def screen_museum_cached(museum, base):
    path = LAUNCH / f'{museum}-screening.json'
    if path.exists():
        return read(path)
    result = screen_museum(museum, base)
    write(path, (encode(result) + '\n').encode())
    return result


def screen():
    base = read(BASE)
    with ThreadPoolExecutor(max_workers=2) as pool:
        results = list(pool.map(lambda museum: screen_museum_cached(museum, base), ADDITIONS))
    accepted = [item for records, _ in results for item in records]
    excluded = {key: reason for _, failed in results for key, reason in failed.items()}
    require(accepted, 'No photograph cleared screening.')
    write(SCREENING, (encode(accepted) + '\n').encode())
    write(EXCLUSIONS, (encode(excluded) + '\n').encode())
    print(f'Selected {len(accepted)} photographs and screened out {len(excluded)} candidates.', flush=True)


def prepare_visual(screened, row):
    entry = screened['entry']
    museum = entry['id'][:2]
    nature = nature_of(museum, row)
    date, role, period = catalog_date(museum, row, nature)
    selection = {'category': THEMES[entry['theme']], 'nature': nature, 'period': period}
    item = normalize(museum, row, selection, entry['id'], entry, {}, None)
    revision = item['revision']
    require(revision['text_sha256'] == entry['text_sha256'], f"Canonical content changed for {entry['id']}.")
    require(licensed_url(revision['citation_url'], SOURCE_HOSTS[museum]), f"Untrusted source URL for {entry['id']}.")
    item['reason'] = 'Launch selection with verified museum photograph and catalog evidence'
    source = {'catalog_title': {'entity': 'specimen', 'role': 'catalog title', 'value': row['title']}}
    if museum == 'dm' and row['materials']:
        materials = [value for value in row['materials'] if len(value) <= 64][:4]
        if materials:
            source['catalog_materials'] = {'entity': 'specimen', 'role': 'cataloged materials', 'value': materials}
    if nature in (None, 'original') and not REPRESENTATION.search(row['title']):
        if museum == 'dm':
            actors = [(actor['role'], actor['name']) for actor in row['actors'] if actor['event'] == 'Production']
        else:
            actors = row['names']
        roles = {'maker', 'manufacturer', 'designer', 'inventor', 'hersteller', 'konstrukteur', 'erfinder'}
        credits = [(actor_role, name) for actor_role, name in actors
                   if actor_role.lower() in roles and name and len(name) <= 100][:3]
        if credits:
            source['catalog_roles'] = {'entity': 'specimen', 'role': 'documented roles and names', 'value': credits}
        passages = [section['text'] for section in revision['original_fields']['sections']
                    if 65 <= len(section['text']) <= 850 and search_term(section['text']) != search_term(row['title'])
                    and not re.search(r'^\s*(?:see |for (?:more|a detailed)|literatur|quelle:|https?://)',
                                      section['text'], re.I)]
        if passages:
            source['catalog_context'] = {'entity': 'as named in the original passage',
                                         'role': 'historical or technical catalog context', 'value': passages[0]}
    facts = {**presentation_identity(item), 'subject': row['title'], 'source': source, 'display_date': date,
             'date_role': role, 'cover_observation': None}
    return item, selection, facts


def complementary(base, reviewed, entries, rows):
    occupied = {item['source_key'] for item in base['records']}
    seen = set().union(*(substantive(item['revision']['original_fields']['sections']) for item in base['records']))
    for entry in entries:
        key = entry['id']
        museum = key[:2]
        require(key not in occupied and key not in base['exclusions'], f'Reviewed evidence {key} already exists.')
        row = rows[museum][entry['original_id']]
        passages = substantive(parts(row, museum)['sections'])
        require(passages.keys() - seen, f'Reviewed evidence {key} has no new substantive passage.')
        item = normalize(museum, row, None, key, entry, {}, reviewed[key])
        revision = item['revision']
        require(licensed_url(revision['citation_url'], SOURCE_HOSTS[museum]), f'Untrusted source URL for {key}.')
        require(revision['text_sha256'] == entry['text_sha256'], f'Canonical content changed for {key}.')
        nature = nature_of(museum, row)
        _, _, period = catalog_date(museum, row, nature)
        item['entry']['nature'] = nature
        if period:
            start, end, role = period
            item['entry'].update(period_start_year=start, period_end_year=end, period_role=role)
        seen.update(passages)
        yield item


def retry_job(job, ledger):
    original_key = job_key(job)
    if ledger.replacement_key(original_key):
        return None
    key = ledger.effective_key(original_key)
    audit = WORK / 'rejected-responses' / f'{key}.json'
    if ledger.state(job_key(job)) != 'rejected' or not audit.is_file():
        return None
    output = read(audit)
    if (output.get('incomplete_details') or {}).get('reason') != 'max_output_tokens':
        return None
    endpoint, label, request, facts = job
    return endpoint, label, {**request, 'max_output_tokens': 900}, facts


def replacement_job(job):
    endpoint, label, request, facts = job
    instructions = request['instructions'] + (' Keep each localized summary to at most 40 words. '
                                               'Put source keys only in the evidence arrays.')
    return endpoint, label, {**request, 'instructions': instructions, 'max_output_tokens': 720}, facts


def launch_inputs(ledger, phase, replace_unresolved=False):
    base = read(BASE)
    screened = read(SCREENING)
    reviewed = read(REVIEWED_EVIDENCE)
    complementary_entries = [entry for entry in json_lines(MANIFEST) if entry['id'] in reviewed and entry['mode'] == 'text']
    require(len(complementary_entries) == len(reviewed), 'Unknown reviewed evidence record.')
    sources = sources_for([*(row['entry'] for row in screened), *complementary_entries])
    visuals = [prepare_visual(row, sources[row['entry']['id'][:2]][row['entry']['original_id']]) for row in screened]
    evidence = list(complementary(base, reviewed, complementary_entries, sources))
    translations = [translation_job(facts, item['record']['id']) for item, _, facts in visuals]
    settled = ('completed', 'rejected')
    if phase in ('retry', 'embed', 'release'):
        require(all(ledger.state(job_key(job)) in settled for job in translations),
                'Settle or reconcile all initial launch translations and complete any replacements first.')
    retries = [retry_job(job, ledger) for job in translations]
    if phase in ('plan', 'embed', 'release', 'preview'):
        translations = [retry if retry and (phase != 'preview' or ledger.state(job_key(retry))) else job
                        for job, retry in zip(translations, retries, strict=True)]
    replacements = []
    if phase in ('plan', 'translate'):
        for index, job in enumerate(translations):
            key = job_key(job)
            recorded = ledger.replacement_key(key)
            if recorded or (replace_unresolved and ledger.state(key) == 'pending' and ledger.effective_key(key) == key):
                replacement = replacement_job(job)
                require(not recorded or recorded == job_key(replacement), f'Replacement request changed for {job[1]}.')
                if not recorded:
                    replacements.append((key, job_key(replacement)))
                translations[index] = replacement
    if phase in ('embed', 'release'):
        require(all(ledger.state(job_key(job)) in settled for job in translations),
                'Complete the bounded launch translation retries before embedding or releasing the collection.')
    records = [item for (item, _, _), job in zip(visuals, translations, strict=True)
               if phase == 'plan' or ledger.state(job_key(job)) not in ('rejected', 'pending')]
    records.extend(evidence)
    vectors = {}
    with sqlite3.connect(f'{EVIDENCE_CACHE.as_uri()}?mode=ro', uri=True) as cache:
        for item in records:
            text_hash = item['revision']['text_sha256']
            vector = base['vectors'].get(text_hash) or embedding(cache, text_hash)
            if vector is not None:
                vectors[text_hash] = vector
                item['embedding_reused'] = True
    require(all(item.get('embedding_reused') for item in evidence), 'Reviewed complementary evidence must have cached vectors.')
    embeds = list(grouped_embedding_jobs({'records': records, 'vectors': vectors}))
    return base, screened, visuals, evidence, vectors, translations, embeds, [retry for retry in retries if retry], replacements


def plan_jobs(visuals, translations, embeds, ledger, limit, planning_only=False):
    # Use the frozen research tokenizer as a planning proxy for Responses, and
    # as the embedding tokenizer for the unchanged whole-record inputs.
    os.environ.setdefault('TIKTOKEN_CACHE_DIR', str(SIZING / '.cache/tokenizer'))
    import tiktoken

    tokenize = tiktoken.get_encoding('cl100k_base').encode_ordinary
    estimated = Counter()
    for endpoint, label, body, _ in [*translations, *embeds]:
        state = ledger.state(job_key((endpoint, label, body, None)))
        if state == 'pending':
            estimated['pending'] += 1
            require(planning_only, f'Uncertain offline operation {label} needs reconciliation before dispatch.')
        if state in ('completed', 'rejected'):
            continue
        if endpoint == 'responses':
            estimated['labels'] += 1
            estimated['input'] += len(tokenize(encode(body))) + 64
            estimated['output'] += body['max_output_tokens']
        else:
            lengths = [len(tokenize(text)) for text in body['input']]
            require(max(lengths) <= 8191, f'Whole-record embedding exceeds the model limit in {label}.')
            estimated['vectors'] += len(lengths)
            estimated['embedding_input'] += sum(lengths)
    translation_rates = RATES['responses']
    projection = (estimated['input'] * translation_rates[0] + estimated['output'] * translation_rates[1]
                  + estimated['embedding_input'] * RATES['embeddings'][0])
    padded = (projection * 125 + 99) // 100
    available = limit - ledger.total()
    require(available >= 0, 'The cumulative ledger already exceeds the authorized ceiling.')
    print(f'{len(visuals)} new illustrated objects. {estimated["labels"]} missing labels '
          f'({len(LOCALES) * estimated["labels"]} presentations) and {estimated["vectors"]} missing vectors.', flush=True)
    print(f'Estimated translation input {estimated["input"]:,}, maximum output {estimated["output"]:,}, '
          f'embedding input {estimated["embedding_input"]:,}. Standard projection {money(projection)}. '
          f'With 25% headroom {money(padded)}. Remaining authorization {money(available)}.', flush=True)
    if planning_only:
        print(f'{estimated["pending"]} matching attempts still require reconciliation. '
              f'Full projection with headroom {"fits" if padded <= available else "exceeds"} the available allowance.')
    else:
        require(padded <= available, 'Projected Standard processing with headroom exceeds the authorized ceiling.')


def assemble(base, screened, visuals, evidence, vectors, translations, embeds, ledger, preview=False):
    excluded = read(EXCLUSIONS)
    amendments = read(AMENDMENTS)
    prepared = []
    for job in embeds:
        state = ledger.state(job_key(job))
        if preview and state != 'completed':
            continue
        output = ledger.cached(job_key(job), job[1])
        require(output is not None, f'Missing settled embeddings starting at {job[1]}.')
        vectors.update(output)
    for screen_row, (item, selection, facts), job in zip(screened, visuals, translations, strict=True):
        key = ledger.effective_key(job_key(job))
        state = ledger.state(job_key(job))
        if preview and state != 'completed':
            status = state or 'missing'
            excluded[item['source_key']] = f'Translation {status}; eligible for later review outside this preview'
            continue
        if state == 'rejected':
            excluded[item['source_key']] = 'Provider response failed translation validation'
            continue
        if state == 'pending':
            excluded[item['source_key']] = 'Translation request unresolved and its spending reservation retained'
            continue
        output = ledger.cached(key, job[1])
        require(output is not None, f'Missing settled translation for {job[1]}.')
        amendment = amendments.get(item['record']['id'])
        if amendment and 'nature' in amendment:
            item['entry']['nature'] = amendment['nature']
        apply_translation(item, selection, facts, output['presentations'], prepared_media(screen_row), key, amendment)
        text_hash = item['revision']['text_sha256']
        if text_hash not in vectors and preview:
            item['embedding_reused'] = False
        elif not item.get('embedding_reused'):
            item['embedding_origin'] = 'generated'
        prepared.append(item)
    for item in [*prepared, *evidence]:
        text_hash = item['revision']['text_sha256']
        if not preview or text_hash in vectors:
            base['vectors'][text_hash] = vectors[text_hash]
    base['records'].extend([*prepared, *evidence])
    base['exclusions'].update(excluded)
    base['rules_version'] = 'local-launch-catalog-preview-v1' if preview else 'local-launch-v1'
    payload = (encode(base) + '\n').encode()
    write(PREVIEW if preview else RELEASE, payload)
    counts = Counter(item['entry']['role'] for item in base['records'])
    print(f'Prepared local-{sha(payload)[:16]} with {dict(counts)}.', flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('phase', choices=('screen', 'media', 'plan', 'translate', 'retry', 'embed', 'release', 'preview'))
    parser.add_argument('--ceiling-usd', type=ceiling, help='Cumulative authorized offline ceiling, including earlier requests.')
    parser.add_argument('--workers', type=int, choices=range(1, 25), default=16)
    parser.add_argument('--replace-unresolved', action='store_true',
                        help='Plan or authorize one replacement per original unresolved launch label while retaining its hold.')
    args = parser.parse_args()
    if args.replace_unresolved and args.phase not in ('plan', 'translate'):
        parser.error('--replace-unresolved applies to the launch plan or initial translation stage.')
    if args.phase == 'screen':
        screen()
    elif args.phase == 'media':
        screened = read(SCREENING)
        with ThreadPoolExecutor(max_workers=8) as pool:
            for index, _ in enumerate(pool.map(prepared_media, screened), 1):
                if index % 250 == 0 or index == len(screened):
                    print(f'Prepared {index}/{len(screened)} photographs', flush=True)
    else:
        ledger = Ledger(LEDGER)
        base, screened, visuals, evidence, vectors, translations, embeds, retries, replacements = launch_inputs(
            ledger, args.phase, args.replace_unresolved)
        if args.phase in ('release', 'preview'):
            assemble(base, screened, visuals, evidence, vectors, translations, embeds, ledger,
                     preview=args.phase == 'preview')
            return
        if args.ceiling_usd is None:
            parser.error('Planning and paid execution require --ceiling-usd.')
        if args.phase == 'plan' and replacements:
            print(f'Planned {len(replacements)} replacements. Their original reservations are included in the balance.',
                  flush=True)
        jobs = retries if args.phase == 'retry' else translations
        plan_jobs(visuals, [] if args.phase == 'embed' else jobs, embeds, ledger, args.ceiling_usd,
                  planning_only=args.phase == 'plan')
        if args.phase == 'translate':
            require_pilot_review(ledger, base, WORK / 'pilot-review.json')
            if replacements:
                ledger.authorize_replacements(replacements, 'Owner authorized up to one M6 replacement per unresolved operation.')
                print(f'Authorized {len(replacements)} replacements. Original reservations remain held.', flush=True)
            run_translations(ledger, translations, args.ceiling_usd, args.workers, continue_with_pending=True)
        elif args.phase == 'retry':
            require_pilot_review(ledger, base, WORK / 'pilot-review.json')
            run_translations(ledger, retries, args.ceiling_usd, min(args.workers, 8), continue_with_pending=True)
        elif args.phase == 'embed':
            run_translations(ledger, embeds, args.ceiling_usd, min(args.workers, 8))


if __name__ == '__main__':
    main()
