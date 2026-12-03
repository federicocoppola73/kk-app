#!/usr/bin/env python3
"""
Estrae da Wikidata (CC0) luogo di nascita e altezza dei giocatori gia' presenti in kk-data, per la sfida Player ID.
Solo libreria standard di Python 3.9+; si lancia dal proprio computer (serve Internet). Se si interrompe, rilanciandolo
riparte da dove era arrivato (usa il file bio-parziale.json accanto al risultato).

Uso:
  python estrai_bio.py --kk-data C:\\percorso\\kk-data
    legge generated/wikidata-players/giocatori-*.json, scrive generated/wikidata-players/bio.json
    e aggiorna manifest.json (aggiunge il file e ricalcola la versione); poi basta fare commit e push di kk-data.
  python estrai_bio.py --kk-data ... --min-links 40     (meno giocatori, piu' veloce)
  python estrai_bio.py --selftest

bio.json: { "Q615": ["Rosario", "", "AR", 170, "l", "1987-06-24", [["bd", 8]]], ... }
          [luogo in inglese, luogo in italiano se diverso (altrimenti ""), codice Paese ISO del luogo ("" se ignoto),
           altezza in cm (0 se ignota), piede preferito ("r", "l", "b" per entrambi, "" se ignoto),
           data di nascita AAAA-MM-GG ("" se Wikidata non ha il giorno preciso), premi [[codice, volte], ...] (solo se ce ne sono)]
Premi: bd Pallone d'Oro, wp FIFA World Player / The Best, gb Pallone d'oro del Mondiale, gs Scarpa d'oro del Mondiale,
       es Scarpa d'oro europea, ue Miglior giocatore UEFA, gy Golden Boy.
"""
import argparse, hashlib, json, os, re, sys, tempfile

import extract  # sparql(), val(), qid()

PLAYERS_DIR = os.path.join('generated', 'wikidata-players')
FILES = ['giocatori-base.json', 'giocatori-esperti.json']
HEIGHT_MIN, HEIGHT_MAX = 140, 225
# Luoghi di nascita che su Wikidata sono un ospedale o un quartiere e non la citta': id -> [luogo EN, luogo IT, Paese]
LUOGHI_MANUALI = {
    'Q11571': ['Funchal', '', 'PT'],  # Cristiano Ronaldo: "Hospital Dr. Nelio Mendonca"
}
# Premi riconosciuti: codice -> espressione sul nome inglese del premio su Wikidata
AWARDS = {
    'bd': re.compile(r"^(FIFA )?Ballon d.Or( \(.*\))?$", re.I),
    'wp': re.compile(r"^(FIFA World Player( of the Year)?|The Best FIFA Men.s Player)$", re.I),
    'gb': re.compile(r"^FIFA World Cup Golden Ball$", re.I),
    'gs': re.compile(r"^FIFA World Cup Golden (Boot|Shoe)$", re.I),
    'es': re.compile(r"^European Golden (Shoe|Boot)$", re.I),
    'ue': re.compile(r"^UEFA (Best Player in Europe|Men.s Player of the Year)( Award)?$", re.I),
    'gy': re.compile(r"^Golden Boy( award)?$", re.I),
}
AWARD_FILTER = "Ballon d|World Player|Best FIFA|Golden Ball|Golden Boot|Golden Shoe|Golden Boy|Best Player in Europe|Player of the Year"


def bio_query(ids):
    values = ' '.join(f'wd:{i}' for i in ids)
    return f'''SELECT ?p ?plEn ?plIt ?cc ?h ?ft ?dob ?prec WHERE {{
  VALUES ?p {{ {values} }}
  OPTIONAL {{ ?p wdt:P19 ?pl . ?pl rdfs:label ?plEn . FILTER(LANG(?plEn) = "en")
             OPTIONAL {{ ?pl rdfs:label ?plIt . FILTER(LANG(?plIt) = "it") }}
             OPTIONAL {{ ?pl wdt:P17 ?pc . ?pc wdt:P297 ?cc }} }}
  OPTIONAL {{ ?p p:P2048/psn:P2048/wikibase:quantityAmount ?h }}
  OPTIONAL {{ ?p p:P569/psv:P569 ?dv . ?dv wikibase:timeValue ?dob ; wikibase:timePrecision ?prec }}
  OPTIONAL {{ ?p wdt:P8006 ?f . ?f rdfs:label ?ft . FILTER(LANG(?ft) = "en") }}
}}'''


def awards_query(ids):
    values = ' '.join(f'wd:{i}' for i in ids)
    return f'''SELECT ?p ?awEn (COUNT(DISTINCT ?st) AS ?n) WHERE {{
  VALUES ?p {{ {values} }}
  ?p p:P166 ?st . ?st ps:P166 ?aw . ?aw rdfs:label ?awEn . FILTER(LANG(?awEn) = "en")
  FILTER(REGEX(?awEn, "{AWARD_FILTER}", "i"))
}} GROUP BY ?p ?awEn'''


def foot_code(label):
    label = (label or '').lower()
    if re.search(r'both|ambi|two', label):
        return 'b'
    return 'l' if 'left' in label else 'r' if 'right' in label else ''


def righe_a_bio(rows):
    """Dalle righe SPARQL a {id: [luogo, luogoIt, paese, altezza, piede, data]}. Piu' righe per lo stesso giocatore: vale la prima con un valore."""
    out = {}
    for r in rows:
        i = extract.qid(extract.val(r, 'p'))
        cur = out.setdefault(i, ['', '', '', 0, '', ''])
        if not cur[5]:
            dob, prec = extract.val(r, 'dob'), extract.val(r, 'prec')
            if dob and prec and int(prec) >= 11 and re.match(r'\d{4}-\d\d-\d\d', dob):
                cur[5] = dob[:10]
        if not cur[4]:
            cur[4] = foot_code(extract.val(r, 'ft'))
        place = extract.val(r, 'plEn')
        if place and not cur[0]:
            cur[0] = place
            it = extract.val(r, 'plIt')
            cur[1] = it if it and it != place else ''
        if place and place == cur[0] and not cur[2]:
            cur[2] = extract.val(r, 'cc') or ''
        h = extract.val(r, 'h')
        if h and not cur[3]:
            try:
                cm = round(float(h) * 100)
                cur[3] = cm if HEIGHT_MIN <= cm <= HEIGHT_MAX else 0
            except ValueError:
                pass
    return out


def righe_a_premi(rows):
    """Dalle righe dei premi a {id: [[codice, volte], ...]}; i premi non riconosciuti si ignorano."""
    tot = {}
    for r in rows:
        nome = extract.val(r, 'awEn') or ''
        codice = next((c for c, rx in AWARDS.items() if rx.match(nome)), None)
        if not codice:
            continue
        i = extract.qid(extract.val(r, 'p'))
        try:
            n = int(extract.val(r, 'n') or 1)
        except ValueError:
            n = 1
        tot.setdefault(i, {})
        tot[i][codice] = tot[i].get(codice, 0) + n
    return {i: [[c, n] for c, n in sorted(d.items(), key=lambda x: list(AWARDS).index(x[0]))] for i, d in tot.items()}


def leggi_giocatori(cartella, min_links):
    ids = []
    for nome in FILES:
        path = os.path.join(cartella, nome)
        if not os.path.exists(path):
            continue
        with open(path, encoding='utf-8') as f:
            ids += [p['i'] for p in json.load(f) if p.get('l', 0) >= min_links]
    return list(dict.fromkeys(ids))


def aggiorna_manifest(cartella, nome='bio.json'):
    """Aggiunge o aggiorna il file nel manifest e ricalcola la versione (stessa formula di pubblica.py)."""
    with open(os.path.join(cartella, nome), 'rb') as f:
        raw = f.read()
    path = os.path.join(cartella, 'manifest.json')
    with open(path, encoding='utf-8') as f:
        manifest = json.load(f)
    voce = {'nome': nome, 'byte': len(raw), 'sha256': hashlib.sha256(raw).hexdigest()}
    manifest['file'] = [x for x in manifest['file'] if x['nome'] != nome] + [voce]
    manifest['versione'] = hashlib.sha256(''.join(x['sha256'] for x in manifest['file']).encode()).hexdigest()[:12]
    with open(path, 'w', encoding='utf-8') as f:
        json.dump(manifest, f, ensure_ascii=False, indent=1)
    return manifest['versione']


def run(args):
    cartella = os.path.join(args.kk_data, PLAYERS_DIR)
    if not os.path.isdir(cartella):
        sys.exit(f'Cartella non trovata: {cartella}\n'
                 'Con --kk-data serve il percorso vero del repository kk-data sul tuo computer '
                 '(quello che contiene la cartella "generated"), con il ramo dati-wikidata attivo.')
    ids = leggi_giocatori(cartella, args.min_links)
    if not ids:
        sys.exit(f'Nessun giocatore trovato in {cartella}: mancano giocatori-base.json e giocatori-esperti.json? '
                 'Controlla di essere sul ramo dati-wikidata (git checkout dati-wikidata && git pull).')
    print(f'{len(ids)} giocatori con almeno {args.min_links} lingue')
    parziale = os.path.join(cartella, 'bio-parziale.json')
    bio = {}
    if os.path.exists(parziale):
        with open(parziale, encoding='utf-8') as f:
            bio = json.load(f)
        print(f'ripresa: {len(bio)} gia\' fatti')
    todo = [i for i in ids if i not in bio]
    for n in range(0, len(todo), args.batch):
        chunk = todo[n:n + args.batch]
        nuovi = righe_a_bio(extract.sparql(bio_query(chunk)))
        for i, premi in righe_a_premi(extract.sparql(awards_query(chunk))).items():
            nuovi.setdefault(i, ['', '', '', 0, '', '']).append(premi)
        bio.update(nuovi)
        for i in chunk:
            bio.setdefault(i, ['', '', '', 0, '', ''])
        with open(parziale, 'w', encoding='utf-8') as f:
            json.dump(bio, f, ensure_ascii=False, separators=(',', ':'))
        print(f'  {min(n + args.batch, len(todo))}/{len(todo)}', file=sys.stderr)
    # nel file finale restano solo i giocatori che hanno almeno il luogo di nascita
    for i, (luogo, luogo_it, paese) in LUOGHI_MANUALI.items():
        if i in bio:
            bio[i][0:3] = [luogo, luogo_it, paese]
    finale = {i: v for i, v in bio.items() if i in set(ids) and v[0]}
    with open(os.path.join(cartella, 'bio.json'), 'w', encoding='utf-8') as f:
        json.dump(finale, f, ensure_ascii=False, separators=(',', ':'))
    versione = aggiorna_manifest(cartella)
    altezze = sum(1 for v in finale.values() if v[3])
    piedi = sum(1 for v in finale.values() if v[4])
    premi = sum(1 for v in finale.values() if len(v) > 6)
    print(f'Salvati {len(finale)} luoghi di nascita su {len(ids)} (altezze: {altezze}, piedi: {piedi}, con premi: {premi}); versione {versione}')
    print('Ora: commit e push di kk-data.')


def selftest():
    def riga(p, plEn=None, plIt=None, cc=None, h=None, ft=None, dob=None, prec=None):
        r = {'p': {'value': f'http://www.wikidata.org/entity/{p}'}}
        for k, v in (('plEn', plEn), ('plIt', plIt), ('cc', cc), ('h', h), ('ft', ft), ('dob', dob), ('prec', prec)):
            if v is not None:
                r[k] = {'value': v}
        return r
    bio = righe_a_bio([
        riga('Q1', 'Rosario', None, 'AR', '1.7', 'left-footedness', '1987-06-24T00:00:00Z', '11'),
        riga('Q2', 'Rome', 'Roma', 'IT', '1.83'),
        riga('Q2', 'Milan', 'Milano', 'IT', '1.84'),   # seconda riga: vale la prima
        riga('Q3', 'Berlin', 'Berlin', None, '3.5', None, '1900-01-01T00:00:00Z', '9'),    # nome uguale -> ""; altezza assurda -> 0
        riga('Q4'),
    ])
    assert bio['Q1'] == ['Rosario', '', 'AR', 170, 'l', '1987-06-24'], bio['Q1']
    assert bio['Q2'] == ['Rome', 'Roma', 'IT', 183, '', ''], bio['Q2']
    assert bio['Q3'] == ['Berlin', '', '', 0, '', ''], bio['Q3']
    assert bio['Q4'] == ['', '', '', 0, '', '']
    assert foot_code('right-footedness') == 'r' and foot_code('both feet') == 'b' and foot_code(None) == ''
    def premio(p, nome, n):
        return {'p': {'value': f'http://www.wikidata.org/entity/{p}'}, 'awEn': {'value': nome}, 'n': {'value': str(n)}}
    premi = righe_a_premi([premio('Q1', "Ballon d'Or", 7), premio('Q1', 'FIFA Ballon d\u2019Or', 1), premio('Q1', 'FIFA World Player of the Year', 2),
                           premio('Q1', 'Ballon d\'Or Dream Team', 1), premio('Q2', 'Golden Boy', 1)])
    assert premi == {'Q1': [['bd', 8], ['wp', 2]], 'Q2': [['gy', 1]]}, premi
    assert 'P8006' in bio_query(['Q1']) and 'P166' in awards_query(['Q1'])
    assert 'wd:Q1 wd:Q2' in bio_query(['Q1', 'Q2'])
    with tempfile.TemporaryDirectory() as d:
        with open(os.path.join(d, 'bio.json'), 'w') as f:
            json.dump({'Q1': ['Rosario', '', 'AR', 170]}, f)
        with open(os.path.join(d, 'manifest.json'), 'w') as f:
            json.dump({'versione': 'x', 'file': [{'nome': 'club.json', 'byte': 1, 'sha256': 'aa'}]}, f)
        v1 = aggiorna_manifest(d)
        v2 = aggiorna_manifest(d)
        assert v1 == v2 and len(json.load(open(os.path.join(d, 'manifest.json')))['file']) == 2
        with open(os.path.join(d, 'g.json'), 'w') as f:
            pass
        with open(os.path.join(d, 'giocatori-base.json'), 'w') as f:
            json.dump([{'i': 'Q1', 'l': 50}, {'i': 'Q2', 'l': 10}], f)
        assert leggi_giocatori(d, 30) == ['Q1']
    print('selftest ok')


if __name__ == '__main__':
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--kk-data', help='cartella del repository kk-data (ramo dati-wikidata)')
    ap.add_argument('--min-links', type=int, default=30, help='lingue minime della pagina Wikipedia')
    ap.add_argument('--batch', type=int, default=150)
    ap.add_argument('--selftest', action='store_true')
    a = ap.parse_args()
    if a.selftest:
        selftest()
    elif a.kk_data:
        run(a)
    else:
        ap.error('serve --kk-data (o --selftest)')
