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
ROLE = {'player': dict(occupation='Q937857', prop='P54'), 'coach': dict(occupation='Q628099', prop='P6087'),
        # panchine lette dal lato del club (P286 "allenatore" sulla voce del club): spesso più complete di P6087
        'coach-club': dict(occupation=None, prop='P286', reverse=True)}

# Squadre da escludere in base al TIPO su Wikidata (riserve, giovanili, nazionali, femminili...) e a qualche nome inequivocabile.
NOT_A_CLUB_TYPE = re.compile(r"reserve|youth|national|under-?\d|junior team|academy|women|futsal|beach|olympic|all-star|selection", re.I)
NOT_A_CLUB_NAME = re.compile(r"national|under-?\d|\bU-?\d{2}\b|olympic|selecci[oó]n|sele[cç][aã]o|nazionale|\bXI\b|all-stars?|\bwomen|youth|\bjuvenil\b|\bprimavera\b$", re.I)
# Squadre B/riserva che Wikidata classifica come club normali: si scartano solo se il giocatore ha, nello stesso periodo,
# una squadra con la stessa prima parola del nome (es. "Real Madrid Castilla" accanto a "Real Madrid").
B_TEAM_SUFFIX = re.compile(r"\b(B|C|D|II|III|Castilla|Atl[eè]tic|Next Gen|Futuro|Jong|Reserves?|Amateure|Juvenil|Primavera|Sub-?\d+)\b$", re.I)
COUNTRY_FALLBACK = {'Kingdom of the Netherlands': 'NL', 'Netherlands': 'NL', 'Czechoslovakia': 'CZ', 'Soviet Union': 'SU', 'Yugoslavia': 'YU', 'West Germany': 'DE', 'East Germany': 'DE'}
HOME_NATIONS = {'England': 'GB-ENG', 'Scotland': 'GB-SCT', 'Wales': 'GB-WLS', 'Northern Ireland': 'GB-NIR'}
SENIOR_NATIONAL = re.compile(r"national (association )?football team$", re.I)
MIN_YEAR, MAX_YEAR = 1880, time.gmtime().tm_year + 1
MACRO_ROLE = {'goalkeeper': 'goalkeeper', 'defender': 'defender', 'centre-back': 'defender', 'full-back': 'defender', 'stopper': 'defender', 'sweeper': 'defender',
              'midfielder': 'midfielder', 'wing half': 'midfielder', 'defensive midfielder': 'midfielder', 'central midfielder': 'midfielder', 'attacking midfielder': 'midfielder',
              'forward': 'forward', 'attacker': 'forward', 'winger': 'forward', 'centre-forward': 'forward', 'striker': 'forward', 'second striker': 'forward'}
ROLE_PRIORITY = ['goalkeeper', 'forward', 'midfielder', 'defender']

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

def macro_role(positions):
    """Dal complesso dei ruoli indicati su Wikidata a uno dei quattro ruoli classici."""
    found = {MACRO_ROLE[p.lower()] for p in positions if p and p.lower() in MACRO_ROLE}
    for role in ROLE_PRIORITY:
        if role in found:
            return role
    return ''

def first_token(name):
    parts = re.split(r"[\s.\-]+", re.sub(r"^(a\.?s\.?|f\.?c\.?|c\.?f\.?|s\.?s\.?c?\.?|club|clube)\s+", "", name.strip(), flags=re.I))
    return next((t.lower() for t in parts if len(t) >= 3), '')

GENERIC_WORDS = {'club', 'clube', 'esporte', 'sport', 'sporte', 'football', 'futebol', 'fútbol', 'futbol', 'atlético', 'atletico', 'associação', 'association',
                 'deportivo', 'sporting', 'united', 'city', 'real', 'sociedade', 'recreativa', 'esportiva', 'sociedad'}

def same_club_name(a, b):
    """Due voci di Wikidata con nomi diversi ma che indicano lo stesso club (es. Atlético Celaya / Club Celaya)."""
    def words(n):
        return {w for w in re.split(r"[\s.\-]+", n.lower()) if len(w) >= 4 and w not in GENERIC_WORDS}
    return bool(words(a) & words(b))

def clean_career(rows):
    """Da righe grezze a carriera pulita: solo club senior con anno di inizio, ordinati, senza doppioni né squadre B."""
    stints = []
    for r in rows:
        name = val(r, 'teamLabel')
        start = year(val(r, 'start'))
        classes = val(r, 'classes') or ''
        if not name or start is None or re.fullmatch(r'Q\d+', name):
            continue
        if NOT_A_CLUB_NAME.search(name) or NOT_A_CLUB_TYPE.search(classes):
            continue
        end = year(val(r, 'end'))
        if start < MIN_YEAR or start > MAX_YEAR:
            continue
        if end is not None and (end < MIN_YEAR or end > MAX_YEAR):
            end = None
        if end is not None and end < start:
            end = start
        loan = 'loan' in (val(r, 'loanLabel') or '').lower()
        iso = val(r, 'iso') or COUNTRY_FALLBACK.get(val(r, 'cLabel') or '', '')
        stints.append(dict(id=qid(val(r, 'team')) if val(r, 'team') else name, name=name, country=iso, flag=flag(iso), **{'from': start}, to=end, loan=loan))
    stints.sort(key=lambda s: (s['from'], s['to'] if s['to'] is not None else 9999, s['name']))
    # squadre B/riserva: stessa prima parola di un'altra squadra del giocatore nello stesso periodo
    keep = []
    for s_ in stints:
        if B_TEAM_SUFFIX.search(s_['name']):
            token = first_token(s_['name'])
            end_ = s_['to'] if s_['to'] is not None else MAX_YEAR
            if token and any(o is not s_ and o['name'] != s_['name'] and first_token(o['name']) == token
                             and o['from'] <= end_ and (o['to'] if o['to'] is not None else MAX_YEAR) >= s_['from'] for o in stints):
                continue
        keep.append(s_)
    # doppioni: stesso club (per identificativo) con stesse date -> uno solo (meglio il non prestito);
    # tratti contigui dello stesso club e stesso tipo -> uniti
    unique = []
    for s_ in keep:
        same = next((u for u in reversed(unique) if (u['from'], u['to']) == (s_['from'], s_['to'])
                     and (u['id'] == s_['id'] or same_club_name(u['name'], s_['name']))), None)
        if same:
            if same['loan'] and not s_['loan']:
                same['loan'] = False
            continue
        last = unique[-1] if unique else None
        if last and last['id'] == s_['id'] and last['loan'] == s_['loan'] and not s_['loan'] \
                and last['to'] is not None and s_['from'] <= last['to'] + 1:
            last['to'] = s_['to'] if s_['to'] is None or s_['to'] > last['to'] else last['to']
            continue
        unique.append(dict(s_))
    return unique

def national_country(rows):
    """Nazionalità sportiva: il Paese della prima nazionale maggiore in cui ha giocato."""
    seniors = []
    for r in rows:
        name = val(r, 'teamLabel') or ''
        iso = val(r, 'iso') or COUNTRY_FALLBACK.get(val(r, 'cLabel') or '', '')
        if SENIOR_NATIONAL.search(name) and not re.search(r'under|youth|olympic|b |amateur|military|women', name, re.I) and iso:
            if iso == 'GB':
                iso = next((c for n, c in HOME_NATIONS.items() if name.startswith(n)), 'GB')
            seniors.append((year(val(r, 'start')) or 9999, iso))
    return min(seniors)[1] if seniors else ''

def usable(career, min_clubs):
    """Scarta carriere 'zoppe': poche squadre o troppo poco chiare."""
    return len({c['name'] for c in career}) >= min_clubs

def players_query(role, country, a, b, min_links, max_links=None):
    cfg = ROLE[role]
    occupation_filter = ('VALUES ?occ { wd:Q937857 wd:Q628099 } ?p wdt:P106 ?occ .' if role == 'player'
                         else f"?p wdt:P106 wd:{cfg['occupation']} ." if cfg['occupation'] else '')
    link = (lambda t, st: f"?{t} p:{cfg['prop']} ?{st} . ?{st} ps:{cfg['prop']} ?p .") if cfg.get('reverse') \
        else (lambda t, st: f"?p p:{cfg['prop']} ?{st} . ?{st} ps:{cfg['prop']} ?{t} .")
    if country:  # persone con almeno un club di quel Paese
        club_filter = f"{link('team', 'st')} ?team wdt:P31 wd:Q476028 ; wdt:P17 wd:{country} ."
    elif cfg.get('reverse'):
        club_filter = f"?anyTeam wdt:{cfg['prop']} ?p ."
    else:  # tutti, per notorietà (numero di lingue della pagina)
        club_filter = f"?p wdt:{cfg['prop']} ?anyTeam ."
    return f'''SELECT DISTINCT ?p ?pLabel ?birth ?links ?natIso ?posLabel WHERE {{
  {occupation_filter}
  ?p wdt:P569 ?birth ; wikibase:sitelinks ?links .
  FILTER(?links >= {min_links}{f' && ?links < {max_links}' if max_links else ''})
  FILTER(?birth >= "{a}-01-01T00:00:00Z"^^xsd:dateTime && ?birth < "{b}-01-01T00:00:00Z"^^xsd:dateTime)
  {club_filter}
  OPTIONAL {{ ?p wdt:P27 ?nat . ?nat wdt:P297 ?natIso }}
  OPTIONAL {{ ?p wdt:P413 ?pos }}
  SERVICE wikibase:label {{ bd:serviceParam wikibase:language "en" . }}
}}'''

def careers_query(role, ids):
    cfg = ROLE[role]
    values = ' '.join('wd:' + i for i in ids)
    return f'''SELECT ?p ?team ?teamLabel ?start ?end ?loanLabel ?iso ?cLabel (GROUP_CONCAT(DISTINCT ?clsLabel; separator="|") AS ?classes) WHERE {{
  VALUES ?p {{ {values} }}
  {('?team p:%s ?st . ?st ps:%s ?p .' if cfg.get('reverse') else '?p p:%s ?st . ?st ps:%s ?team .') % (cfg['prop'], cfg['prop'])}
  OPTIONAL {{ ?st pq:P580 ?start }} OPTIONAL {{ ?st pq:P582 ?end }} OPTIONAL {{ ?st pq:P1642 ?loan }}
  OPTIONAL {{ ?team wdt:P17 ?c . OPTIONAL {{ ?c wdt:P297 ?iso }} }}
  OPTIONAL {{ ?team wdt:P31 ?cls . ?cls rdfs:label ?clsLabel . FILTER(lang(?clsLabel) = "en") }}
  SERVICE wikibase:label {{ bd:serviceParam wikibase:language "en" . }}
}} GROUP BY ?p ?team ?teamLabel ?start ?end ?loanLabel ?iso ?cLabel'''

def fetch_people(args, country, a, b, lo=None, hi=None):
    """Scarica un intervallo di anni di nascita; se fallisce lo divide a metà.
    Se un anno solo è troppo pesante, lo divide per numero di lingue della pagina (poche lingue, tante, tantissime)."""
    lo = args.min_links if lo is None else lo
    try:
        return sparql(players_query(args.role, country, a, b, lo, hi))
    except WikidataError:
        if b - a > 1:
            m = (a + b) // 2
            print(f'  divido {a}-{b - 1} in {a}-{m - 1} e {m}-{b - 1}', file=sys.stderr)
            return fetch_people(args, country, a, m, lo, hi) + fetch_people(args, country, m, b, lo, hi)
        top = hi if hi else 200
        if top - lo <= 2:
            print(f'  anno {a} con {lo}-{top} lingue troppo pesante, lo salto', file=sys.stderr)
            return []
        mid = lo + 10 if hi is None and lo < 60 else (lo + top) // 2
        print(f'  anno {a}: divido per lingue ({lo}-{mid - 1} e {mid}-{top - 1 if hi else "oltre"})', file=sys.stderr)
        return fetch_people(args, country, a, b, lo, mid) + fetch_people(args, country, a, b, mid, hi)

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
    countries = args.country or [None]
    for country in countries:
        for a in range(args.from_year, args.to_year, args.step):
            b = min(a + args.step, args.to_year)
            print(f'{args.role} {country or "tutti i Paesi"} nati {a}-{b - 1}…', file=sys.stderr)
            for r in fetch_people(args, country, a, b):
                pid = qid(val(r, 'p'))
                p = people.setdefault(pid, dict(id=pid, name=val(r, 'pLabel'), birthYear=year(val(r, 'birth')),
                                                 nationalities=[], positions=set(), links=int(val(r, 'links'))))
                if val(r, 'natIso') and val(r, 'natIso') not in p['nationalities']:
                    p['nationalities'].append(val(r, 'natIso'))
                if val(r, 'posLabel'):
                    p['positions'].add(val(r, 'posLabel'))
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
            rows = rows_by.get(pid, [])
            career = clean_career(rows)
            p = people[pid]
            if not usable(career, args.min_clubs) or re.fullmatch(r'Q\d+', p['name'] or ''):
                dropped += 1
                continue
            # nazionalità: nazionale maggiore; altrimenti la cittadinanza che coincide con più club; altrimenti la prima
            nationality = national_country(rows)
            if not nationality and p['nationalities']:
                counts = {n: sum(1 for c in career if c['country'] == n) for n in p['nationalities']}
                nationality = max(p['nationalities'], key=lambda n: counts[n])
            out.append(dict(id=pid, name=p['name'], birthYear=p['birthYear'], nationality=nationality,
                            position=macro_role(p['positions']), links=p['links'], difficulty=difficulty(p['links']), clubs=career))
        print(f'  carriere {min(i + args.batch, len(ids))}/{len(ids)} (tenute {len(out)})', file=sys.stderr)
        if (i // args.batch) % 20 == 19:
            partial = sorted(out, key=lambda x: -x['links'])
            json.dump(partial, open(args.out + '.parziale', 'w', encoding='utf-8'), ensure_ascii=False)
    out.sort(key=lambda x: -x['links'])
    json.dump(out, open(args.out, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    by = {}
    for p in out: by[p['difficulty']] = by.get(p['difficulty'], 0) + 1
    print(f'Salvate {len(out)} carriere in {args.out} (scartate {dropped}). Per difficoltà: {by}')

def selftest():
    """Prove di pulizia su dati reali di Wikidata (Pirlo, Maradona, Messi, Batistuta) e su casi limite."""
    def row(team, start, end, loan=None, iso='IT', classes='association football club'):
        r = {'teamLabel': {'value': team}, 'iso': {'value': iso}, 'classes': {'value': classes}}
        if start: r['start'] = {'value': f'{start}-01-01T00:00:00Z'}
        if end: r['end'] = {'value': f'{end}-01-01T00:00:00Z'}
        if loan: r['loanLabel'] = {'value': 'loan'}
        return r
    # Pirlo: giovanili e nazionali escluse, prestiti segnalati
    rows = [row('Italy national under-15 football team', 1994, 1994), row('Brescia Calcio', 1995, 1998),
            row('Italy national under-21 football team', 1998, 2002), row('Inter Milan', 1998, 2001),
            row('AS Reggina 1914', 1999, 2000, loan=True), row('Brescia Calcio', 2001, 2001, loan=True),
            row('AC Milan', 2001, 2011), row("Italy men's national association football team", 2002, 2015),
            row('Juventus FC', 2011, 2015), row('New York City FC', 2015, 2017, iso='US')]
    career = clean_career(rows)
    names = [c['name'] for c in career]
    assert names == ['Brescia Calcio', 'Inter Milan', 'AS Reggina 1914', 'Brescia Calcio', 'AC Milan', 'Juventus FC', 'New York City FC'], names
    assert [c['loan'] for c in career] == [False, False, True, True, False, False, False]
    assert career[-1]['flag'] == '🇺🇸' and usable(career, 3) and not usable(career[:2], 3)
    assert national_country(rows) == 'IT'
    # Maradona: "Argentinos Juniors" e "Boca Juniors" sono club veri e non vanno scartati
    m = clean_career([row('Argentinos Juniors', 1976, 1981, iso='AR'), row('Boca Juniors', 1981, 1982, iso='AR'), row('FC Barcelona', 1982, 1984, iso='ES')])
    assert [c['name'] for c in m] == ['Argentinos Juniors', 'Boca Juniors', 'FC Barcelona'], m
    # Messi: squadre B/riserva fuori (per tipo e per nome), nazionali giovanili fuori, nazionalità dalla nazionale maggiore
    me = [row('FC Barcelona C', 2003, 2004, iso='ES'), row('FC Barcelona Atlètic', 2004, 2005, iso='ES', classes='association football club|reserve team'),
          row('FC Barcelona', 2004, 2021, iso='ES'), row('Paris Saint-Germain FC', 2021, 2023, iso='FR'), row('Inter Miami CF', 2023, None, iso='US'),
          row('Argentina national under-20 football team', 2004, 2005, iso='AR', classes='national association football team'),
          row('Argentina national football team', 2005, 2026, iso='AR', classes="men's national association football team")]
    assert [c['name'] for c in clean_career(me)] == ['FC Barcelona', 'Paris Saint-Germain FC', 'Inter Miami CF']
    assert national_country(me) == 'AR'
    # Club con più tipi su Wikidata (es. Barcellona: "representation team|professional sports team") restano club
    assert [c['name'] for c in clean_career([row('FC Barcelona', 1982, 1984, iso='ES', classes="representation team|professional sports team|men's association football team")])] == ['FC Barcelona']
    # Date impossibili: anno 1 o 19 scartati, fine prima dell'inizio corretta; tratti contigui uniti
    bad = clean_career([row('FC Anzhi Makhachkala', 1, 2012, iso='RU'), row('Deportivo Cali', 1996, 1988, iso='CO')])
    assert [(c['name'], c['from'], c['to']) for c in bad] == [('Deportivo Cali', 1996, 1996)], bad
    merged = clean_career([row('Juventus FC', 1993, 2002), row('Juventus FC', 2002, 2012), row('Torino FC', 2012, 2014)])
    assert [(c['name'], c['from'], c['to']) for c in merged] == [('Juventus FC', 1993, 2012), ('Torino FC', 2012, 2014)], merged
    # Stesso club con due nomi (stesso identificativo Wikidata): un solo tratto; Paesi Bassi senza codice; Inghilterra/Scozia
    def row2(team, tid, start, end, label=None, iso=None, c=None, loan=None):
        r = row(team, start, end, loan=loan, iso=iso or 'XX')
        r['team'] = {'value': 'http://www.wikidata.org/entity/' + tid}
        if iso is None: del r['iso']
        if c: r['cLabel'] = {'value': c}
        return r
    cel = clean_career([row2('Atlético Celaya', 'Q1', 1995, 1998, iso='MX'), row2('Club Celaya', 'Q1', 1995, 1998, iso='MX'), row2('Valencia', 'Q2', 1990, 1991, iso='ES'), row2('Valencia', 'Q2', 1990, 1991, iso='ES', loan=True)])
    assert [c['name'] for c in cel] == ['Valencia', 'Atlético Celaya'] and not cel[0]['loan'], cel
    nl = clean_career([row2('AFC Ajax', 'Q3', 1980, 1987, c='Kingdom of the Netherlands')])
    assert nl[0]['country'] == 'NL' and nl[0]['flag'] == '🇳🇱', nl
    en = [row2('England national football team', 'Q4', 1986, 1992, iso='GB', c='United Kingdom')]
    en[0]['classes'] = {'value': "men's national association football team"}
    assert national_country(en) == 'GB-ENG'
    nlnat = [row2('Netherlands national football team', 'Q5', 1981, 1994, c='Kingdom of the Netherlands')]
    assert national_country(nlnat) == 'NL'
    # Colonia - Parigi - Colonia: non si fondono i due periodi al Colonia
    lb = clean_career([row2('1. FC Köln', 'Q6', 1978, 1986, iso='DE'), row2('Racing Paris', 'Q7', 1986, 1987, iso='FR'), row2('1. FC Köln', 'Q6', 1987, 1993, iso='DE')])
    assert [(c['name'], c['from'], c['to']) for c in lb] == [('1. FC Köln', 1978, 1986), ('Racing Paris', 1986, 1987), ('1. FC Köln', 1987, 1993)], lb
    # stesso club con due voci diverse di Wikidata e stesse date
    ce = clean_career([row2('Atlético Celaya', 'Q8', 1995, 1998, iso='MX'), row2('Club Celaya', 'Q9', 1995, 1998, iso='MX')])
    assert [c['name'] for c in ce] == ['Atlético Celaya'], ce
    # Ruoli e difficoltà
    assert macro_role({'wing half'}) == 'midfielder' and macro_role({'forward', 'winger'}) == 'forward' and macro_role({'goalkeeper'}) == 'goalkeeper' and macro_role(set()) == ''
    assert difficulty(86) == 'iconic' and difficulty(12) == 'hard' and difficulty(3) == 'expert'
    print('selftest ok:', ' → '.join(f"{c['name']} {c['from']}–{c['to']}{' (prestito)' if c['loan'] else ''}" for c in career))

if __name__ == '__main__':
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--role', choices=['player', 'coach', 'coach-club'], default='player')
    ap.add_argument('--country', action='append', default=[], help='QID del Paese del club (ripetibile)')
    ap.add_argument('--from-year', type=int, default=1900, help='anno di nascita minimo')
    ap.add_argument('--to-year', type=int, default=2008, help='anno di nascita massimo (escluso)')
    ap.add_argument('--step', type=int, default=2, help='anni di nascita per ogni richiesta')
    ap.add_argument('--min-links', type=int, default=5, help='lingue minime della pagina Wikipedia')
    ap.add_argument('--min-clubs', type=int, default=1, help='club senior minimi per tenere una carriera (il quiz Percorso userà solo quelle con 3 o più)')
    ap.add_argument('--batch', type=int, default=25)
    ap.add_argument('--out', default='carriere.json')
    ap.add_argument('--selftest', action='store_true')
    a = ap.parse_args()
    if a.selftest: selftest()
    elif not a.country and a.min_links < 15: ap.error('senza --country usa --min-links 15 o più (altrimenti sono centinaia di migliaia di persone)')
    else: run(a)
