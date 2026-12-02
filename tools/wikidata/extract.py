#!/usr/bin/env python3
"""
Estrae carriere di calciatori o allenatori da Wikidata (CC0) per il database di Kit & Kick.
Solo libreria standard di Python 3.9+. Si lancia dal proprio computer (serve Internet).

Esempi:
  python extract.py --role player --country Q38 --country Q414 --country Q155 --out pilota-giocatori.json
  python extract.py --role coach  --country Q38 --out pilota-allenatori.json
  python extract.py --selftest

Paesi (QID Wikidata): Italia Q38, Argentina Q414, Brasile Q155, USA Q30, Messico Q96,
Germania Q183, Francia Q142, Spagna Q29, Portogallo Q45, Paesi Bassi Q55, Regno Unito Q145.
La selezione è "persone che hanno avuto almeno un club di quel Paese", per ogni livello di campionato.
"""
import argparse, json, re, sys, time, urllib.parse, urllib.request

ENDPOINT = 'https://query.wikidata.org/sparql'
UA = 'KitAndKickDataBuilder/0.1 (info.fc.developer@gmail.com)'
ROLE = {'player': dict(occupation='Q937857', prop='P54'), 'coach': dict(occupation='Q628099', prop='P6087')}

# Squadre da escludere: nazionali, giovanili, riserve/B, olimpiche.
NOT_A_CLUB = re.compile(
    r"national|under-?\d|\bU-?\d{2}\b|olympic|youth|primavera|juniors?\b|reserves?|\bB team\b|\bII\b|\bB$|\bC$|"
    r"academy|amateur|selección|seleção|nazionale|\bXI\b|all-stars?|\bwomen", re.I)

class WikidataError(Exception):
    pass

def sparql(query, tries=3):
    url = ENDPOINT + '?format=json&query=' + urllib.parse.quote(query, safe='')
    for attempt in range(tries):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': UA, 'Accept': 'application/sparql-results+json'})
            with urllib.request.urlopen(req, timeout=90) as r:
                return json.load(r)['results']['bindings']
        except Exception as e:  # 429, 504, rete...
            wait = 5 * (attempt + 1)
            print(f'  tentativo {attempt + 1} fallito ({e}); riprovo tra {wait}s', file=sys.stderr)
            time.sleep(wait)
    raise WikidataError('Wikidata non risponde')

def val(row, key):
    return row[key]['value'] if key in row else None

def qid(uri):
    return uri.rsplit('/', 1)[-1] if uri else None

def year(iso):
    return int(iso[:4]) if iso and re.match(r'-?\d{4}', iso) else None

def flag(iso2):
    return ''.join(chr(0x1F1E6 + ord(c) - 65) for c in iso2.upper()) if iso2 and len(iso2) == 2 else '🏳️'

def difficulty(links):
    """Più lingue ha la pagina, più il personaggio è famoso."""
    return 'iconic' if links >= 60 else 'known' if links >= 25 else 'hard' if links >= 10 else 'expert'

def clean_career(rows):
    """Da righe grezze a carriera pulita: solo club senior con anno di inizio, ordinati, senza doppioni."""
    stints = []
    for r in rows:
        name = val(r, 'teamLabel')
        start = year(val(r, 'start'))
        if not name or start is None or NOT_A_CLUB.search(name) or re.fullmatch(r'Q\d+', name):
            continue
        end = year(val(r, 'end'))
        loan = 'loan' in (val(r, 'loanLabel') or '').lower()
        stints.append(dict(name=name, country=val(r, 'iso') or '', flag=flag(val(r, 'iso') or ''), **{'from': start}, to=end, loan=loan))
    stints.sort(key=lambda s: (s['from'], s['to'] if s['to'] is not None else 9999))
    unique = []
    for s in stints:
        if unique and unique[-1]['name'] == s['name'] and unique[-1]['from'] == s['from'] and unique[-1]['to'] == s['to']:
            continue
        unique.append(s)
    return unique

def usable(career, min_clubs):
    """Scarta carriere 'zoppe': poche squadre o troppo poco chiare."""
    return len({c['name'] for c in career}) >= min_clubs

def players_query(role, country, a, b, min_links):
    cfg = ROLE[role]
    return f'''SELECT DISTINCT ?p ?pLabel ?birth ?links ?natIso ?posLabel WHERE {{
  ?p wdt:P106 wd:{cfg['occupation']} ; wdt:P569 ?birth ; wikibase:sitelinks ?links .
  FILTER(?links >= {min_links})
  FILTER(?birth >= "{a}-01-01T00:00:00Z"^^xsd:dateTime && ?birth < "{b}-01-01T00:00:00Z"^^xsd:dateTime)
  ?p p:{cfg['prop']} ?st . ?st ps:{cfg['prop']} ?team .
  ?team wdt:P31 wd:Q476028 ; wdt:P17 wd:{country} .
  OPTIONAL {{ ?p wdt:P27 ?nat . ?nat wdt:P297 ?natIso }}
  OPTIONAL {{ ?p wdt:P413 ?pos }}
  SERVICE wikibase:label {{ bd:serviceParam wikibase:language "en" . }}
}}'''

def careers_query(role, ids):
    cfg = ROLE[role]
    values = ' '.join('wd:' + i for i in ids)
    return f'''SELECT ?p ?teamLabel ?start ?end ?loanLabel ?iso WHERE {{
  VALUES ?p {{ {values} }}
  ?p p:{cfg['prop']} ?st . ?st ps:{cfg['prop']} ?team .
  OPTIONAL {{ ?st pq:P580 ?start }} OPTIONAL {{ ?st pq:P582 ?end }} OPTIONAL {{ ?st pq:P1642 ?loan }}
  OPTIONAL {{ ?team wdt:P17 ?c . ?c wdt:P297 ?iso }}
  SERVICE wikibase:label {{ bd:serviceParam wikibase:language "en" . }}
}}'''

def fetch_people(args, country, a, b):
    """Scarica un intervallo di anni di nascita; se fallisce lo divide a metà e riprova."""
    try:
        return sparql(players_query(args.role, country, a, b, args.min_links))
    except WikidataError:
        if b - a <= 1:
            print(f'  anno {a} troppo pesante, lo salto', file=sys.stderr)
            return []
        m = (a + b) // 2
        print(f'  divido {a}-{b - 1} in {a}-{m - 1} e {m}-{b - 1}', file=sys.stderr)
        return fetch_people(args, country, a, m) + fetch_people(args, country, m, b)

def fetch_careers(args, chunk):
    """Scarica le carriere di un gruppo di persone; se fallisce lo divide a metà."""
    try:
        return sparql(careers_query(args.role, chunk))
    except WikidataError:
        if len(chunk) <= 1:
            print(f'  carriera di {chunk[0]} troppo pesante, la salto', file=sys.stderr)
            return []
        h = len(chunk) // 2
        return fetch_careers(args, chunk[:h]) + fetch_careers(args, chunk[h:])

def run(args):
    people = {}
    for country in args.country:
        for a in range(args.from_year, args.to_year, args.step):
            b = min(a + args.step, args.to_year)
            print(f'{args.role} {country} nati {a}-{b - 1}…', file=sys.stderr)
            for r in fetch_people(args, country, a, b):
                pid = qid(val(r, 'p'))
                p = people.setdefault(pid, dict(id=pid, name=val(r, 'pLabel'), birthYear=year(val(r, 'birth')),
                                                 nationality=val(r, 'natIso') or '', position=val(r, 'posLabel') or '',
                                                 links=int(val(r, 'links'))))
                if not p['position'] and val(r, 'posLabel'):
                    p['position'] = val(r, 'posLabel')
            time.sleep(1.5)
    print(f'{len(people)} persone trovate. Scarico le carriere…', file=sys.stderr)
    ids = list(people)
    out, dropped = [], 0
    for i in range(0, len(ids), args.batch):
        chunk = ids[i:i + args.batch]
        rows_by = {}
        for r in fetch_careers(args, chunk):
            rows_by.setdefault(qid(val(r, 'p')), []).append(r)
        for pid in chunk:
            career = clean_career(rows_by.get(pid, []))
            p = people[pid]
            if not usable(career, args.min_clubs) or re.fullmatch(r'Q\d+', p['name'] or ''):
                dropped += 1
                continue
            out.append(dict(id=pid, name=p['name'], birthYear=p['birthYear'], nationality=p['nationality'],
                            position=p['position'], links=p['links'], difficulty=difficulty(p['links']), clubs=career))
        print(f'  carriere {min(i + args.batch, len(ids))}/{len(ids)} (tenute {len(out)})', file=sys.stderr)
        if (i // args.batch) % 20 == 19:
            partial = sorted(out, key=lambda x: -x['links'])
            json.dump(partial, open(args.out + '.parziale', 'w', encoding='utf-8'), ensure_ascii=False)
        time.sleep(1.5)
    out.sort(key=lambda x: -x['links'])
    json.dump(out, open(args.out, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    by = {}
    for p in out: by[p['difficulty']] = by.get(p['difficulty'], 0) + 1
    print(f'Salvate {len(out)} carriere in {args.out} (scartate {dropped}). Per difficoltà: {by}')

def selftest():
    """Prova di pulizia su dati veri di Andrea Pirlo (da Wikidata)."""
    def row(team, start, end, loan=None, iso='IT'):
        r = {'teamLabel': {'value': team}, 'iso': {'value': iso}}
        if start: r['start'] = {'value': f'{start}-01-01T00:00:00Z'}
        if end: r['end'] = {'value': f'{end}-01-01T00:00:00Z'}
        if loan: r['loanLabel'] = {'value': 'loan'}
        return r
    rows = [row('Italy national under-15 football team', 1994, 1994), row('Brescia Calcio', 1995, 1998),
            row('Italy national under-21 football team', 1998, 2002), row('Inter Milan', 1998, 2001),
            row('AS Reggina 1914', 1999, 2000, loan=True), row('Brescia Calcio', 2001, 2001, loan=True),
            row('AC Milan', 2001, 2011), row("Italy men's national association football team", 2002, 2015),
            row('Juventus FC', 2011, 2015), row('New York City FC', 2015, 2017, iso='US')]
    career = clean_career(rows)
    names = [c['name'] for c in career]
    assert names == ['Brescia Calcio', 'Inter Milan', 'AS Reggina 1914', 'Brescia Calcio', 'AC Milan', 'Juventus FC', 'New York City FC'], names
    assert [c['loan'] for c in career] == [False, False, True, True, False, False, False]
    assert career[-1]['flag'] == '🇺🇸' and usable(career, 3)
    assert not usable(career[:2], 3)
    assert difficulty(86) == 'iconic' and difficulty(12) == 'hard' and difficulty(3) == 'expert'
    print('selftest ok:', ' → '.join(f"{c['name']} {c['from']}–{c['to']}{' (prestito)' if c['loan'] else ''}" for c in career))

if __name__ == '__main__':
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--role', choices=['player', 'coach'], default='player')
    ap.add_argument('--country', action='append', default=[], help='QID del Paese del club (ripetibile)')
    ap.add_argument('--from-year', type=int, default=1930, help='anno di nascita minimo')
    ap.add_argument('--to-year', type=int, default=2008, help='anno di nascita massimo (escluso)')
    ap.add_argument('--step', type=int, default=2, help='anni di nascita per ogni richiesta')
    ap.add_argument('--min-links', type=int, default=5, help='lingue minime della pagina Wikipedia')
    ap.add_argument('--min-clubs', type=int, default=3, help='club senior minimi per tenere una carriera')
    ap.add_argument('--batch', type=int, default=25)
    ap.add_argument('--out', default='carriere.json')
    ap.add_argument('--selftest', action='store_true')
    a = ap.parse_args()
    if a.selftest: selftest()
    elif not a.country: ap.error('indica almeno un --country (es. Q38 per l’Italia)')
    else: run(a)
