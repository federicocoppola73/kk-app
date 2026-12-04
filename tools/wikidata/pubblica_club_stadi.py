#!/usr/bin/env python3
"""Prepara i file di club e stadi per kk-data (scaricati dall'app on demand, come giocatori e allenatori).

Uso:
    python pubblica_club_stadi.py club-stadi.json --colori colori-manuali.json --out ../kk-data/generated/wikidata-clubs

Tiene solo club e stadi con TUTTI e 4 gli indizi:
  club:  fondazione, colori, campionato, citta'      stadi: apertura, capienza, campionato, citta'
Scrive clubs.json, stadi.json e manifest.json (versione = hash del contenuto, sha256 per file).

Club:  { i: id Wikidata, n: nome da mostrare, p: paese, v: livello (1 prima, 2 seconda divisione), g: campionato,
         f: anno di fondazione, k: [colori in inglese], c: citta' (inglese), ci: citta' in italiano (solo se diversa), w: pagine Wikipedia, s: id stadio o "" }
Stadio: { i, n: nome, p: paese, v: livello, g: campionato, a: anno di apertura, k: capienza, c: citta', b: [id club], w: pagine Wikipedia del club piu' noto che ci gioca }
"""
import argparse, datetime, hashlib, json, os, re

FONTE = 'Wikidata (CC0 1.0), https://www.wikidata.org'

# Nomi da mostrare quando quello breve calcolato dalla regola non basta ("United", "Los Angeles", "Paris")
NOMI = {'Q238593': 'D.C. United', 'Q18380286': 'LAFC', 'Q167615': 'CF Montréal', 'Q642291': 'FC Dallas', 'Q47518754': 'Nashville SC',
        'Q20855983': 'FC Cincinnati', 'Q78944434': 'Charlotte FC', 'Q60643348': 'Austin FC', 'Q1051013': 'Paris FC',
        'Q582342': None}
# Voci che non sono club veri o sono doppioni (es. un "Real Madrid" argentino, squadre di polizia, un secondo Nashville)
ESCLUDI = {'Q2469894', 'Q115476719', 'Q1879338', 'Q24185298'}


# Colori scritti in modi diversi su Wikidata -> elenco fisso (cosi' nell'app si traducono 12 parole)
COLORE = {'bordeaux': 'maroon', 'garnet': 'maroon', 'claret': 'maroon', 'burgundy': 'maroon', 'royal blue': 'blue', 'azure': 'blue',
          'ultramarine': 'blue', 'light blue': 'sky blue', 'mauve': 'purple', 'violet': 'purple', 'amber': 'yellow', 'grey': 'grey',
          'gray': 'grey', 'brown': 'brown', 'pink': 'pink'}


def colori_puliti(lista):
    out = []
    for c in lista:
        for pezzo in re.split(r'[-/]', c):  # "blue-white" -> blue, white
            pezzo = COLORE.get(pezzo.strip().lower(), pezzo.strip().lower())
            if pezzo and pezzo not in out:
                out.append(pezzo)
    return out


def citta_ok(c):
    return bool(c) and not re.fullmatch(r'Q\d+', c)


# Citta' che su Wikidata sono un ente amministrativo e non il nome che la gente usa: nome inglese -> (inglese, italiano)
CITTA_NOMI = {
    'Commune of Monaco': ('Monaco (Monte Carlo)', 'Monaco (Montecarlo)'),
    'London Borough of Haringey': ('London', 'Londra'),
    'London Borough of Newham': ('London', 'Londra'),
    'Aguascalientes City': ('Aguascalientes', None),
}


def citta_en_it(o):
    """(nome inglese, nome italiano o None se uguale): il nome mostrato dipende dalla lingua dell'app."""
    en = o.get('citta') if citta_ok(o.get('citta')) else o.get('cittaIt')
    it = o.get('cittaIt') if citta_ok(o.get('cittaIt')) else None
    if en in CITTA_NOMI:
        en, it = CITTA_NOMI[en]
    return en, (it if it and it != en else None)


def completo_club(c):
    return bool(c.get('fondato') and c.get('colori') and c.get('campionatoNome') and citta_ok(c.get('cittaIt') or c.get('citta')))


def completo_stadio(s):
    return bool(s.get('aperto') and s.get('capienza') and s.get('campionatoNome') and citta_ok(s.get('cittaIt') or s.get('citta'))
                and s.get('nome') and not re.fullmatch(r'Q\d+', s['nome']))


def costruisci(dati, colori, stadi_extra=None):
    club_ok = {}
    for c in dati['club']:
        if c['id'] in ESCLUDI:
            continue
        if c['id'] in colori:  # i colori scritti a mano hanno sempre la precedenza: quelli di Wikidata includono trasferte e storia
            c = dict(c, colori=colori[c['id']])
        if not completo_club(c):
            continue
        nome = NOMI.get(c['id']) or c['breve'] or c['nome']
        if re.fullmatch(r'Q\d+', nome or ''):
            continue
        club_ok[c['id']] = {'i': c['id'], 'n': nome, 'p': c['paese'], 'v': c['livello'], 'g': c['campionatoNome'], 'f': c['fondato'],
                            'k': colori_puliti(c['colori']), 'c': citta_en_it(c)[0], 'w': c['links'], 's': c.get('stadioId') or ''}
        if citta_en_it(c)[1]:
            club_ok[c['id']]['ci'] = citta_en_it(c)[1]
    # doppioni di nome nello stesso Paese: si tiene il piu' noto
    per_nome = {}
    for c in sorted(club_ok.values(), key=lambda x: -x['w']):
        per_nome.setdefault((c['p'], c['n'].lower()), c)
    club = sorted(per_nome.values(), key=lambda x: (x['p'], x['v'] or 9, -x['w']))
    ids = {c['i'] for c in club}
    fama = {c['i']: c['w'] for c in club}
    stadi, visti = [], set()
    for s in dati['stadi']:
        if stadi_extra and s['id'] in stadi_extra:  # anno e capienza letti da Wikipedia: solo dove Wikidata non li ha
            s = dict(s, **{k: v for k, v in stadi_extra[s['id']].items() if not s.get(k)})
        if not completo_stadio(s):
            continue
        ospiti = [i for i in s['club'] if i in ids]
        if not ospiti:
            continue
        chiave = (s['nome'].lower(), citta_en_it(s)[0])
        if chiave in visti:
            continue
        visti.add(chiave)
        stadi.append({'i': s['id'], 'n': s['nome'], 'p': s['paese'], 'v': s['livello'], 'g': s['campionatoNome'], 'a': s['aperto'],
                      'k': s['capienza'], 'c': citta_en_it(s)[0], 'b': ospiti, 'w': max(fama[i] for i in ospiti)})
        if citta_en_it(s)[1]:
            stadi[-1]['ci'] = citta_en_it(s)[1]
    stadi.sort(key=lambda x: (x['p'], x['v'] or 9, x['n']))
    return club, stadi


def scrivi(club, stadi, out):
    os.makedirs(out, exist_ok=True)
    file = []
    for nome, dati in (('clubs.json', club), ('stadi.json', stadi)):
        raw = json.dumps(dati, ensure_ascii=False, separators=(',', ':')).encode('utf-8')
        with open(os.path.join(out, nome), 'wb') as f:
            f.write(raw)
        file.append({'nome': nome, 'byte': len(raw), 'sha256': hashlib.sha256(raw).hexdigest()})
    versione = hashlib.sha256(''.join(f['sha256'] for f in file).encode()).hexdigest()[:12]
    manifest = {'versione': versione, 'creato': datetime.date.today().isoformat(), 'fonte': FONTE, 'club': len(club), 'stadi': len(stadi), 'file': file}
    with open(os.path.join(out, 'manifest.json'), 'w', encoding='utf-8') as f:
        json.dump(manifest, f, ensure_ascii=False, indent=1)
    return manifest


def selftest():
    base = dict(campionatoNome='Serie A', livello=1, links=50, stadioId='S1', citta='Rome', cittaIt='Roma', nome='AS Roma', breve='Roma', paese='IT')
    dati = {'club': [dict(base, id='Q1', fondato=1927, colori=['red']), dict(base, id='Q2', fondato=1900, colori=[], breve='Senza colori'),
                     dict(base, id='Q3', fondato=1900, colori=['white'], cittaIt='Q999', citta='Q999', breve='Citta rotta'),
                     dict(base, id='Q4', fondato=1900, colori=['white'], breve='Roma', links=10)],
            'stadi': [{'id': 'S1', 'nome': 'Olimpico', 'aperto': 1953, 'capienza': 70000, 'citta': 'Rome', 'cittaIt': 'Roma', 'paese': 'IT',
                       'campionatoNome': 'Serie A', 'livello': 1, 'club': ['Q1']},
                      {'id': 'S2', 'nome': 'Senza capienza', 'aperto': 1900, 'capienza': None, 'citta': 'X', 'paese': 'IT', 'campionatoNome': 'Serie A', 'livello': 1, 'club': ['Q1']}]}
    club, stadi = costruisci(dati, {'Q2': ['yellow']})
    assert [c['i'] for c in club] == ['Q1', 'Q2'], club  # Q3 senza citta', Q4 doppione di nome
    assert colori_puliti(['blue-white', 'bordeaux', 'royal blue']) == ['blue', 'white', 'maroon']
    assert club[1]['k'] == ['yellow'] and len(stadi) == 1 and stadi[0]['b'] == ['Q1']
    print('selftest ok')


if __name__ == '__main__':
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('input', nargs='?')
    ap.add_argument('--colori', nargs='+', help='uno o piu\' file: i successivi hanno la precedenza (metti colori-manuali.json per ultimo)')
    ap.add_argument('--stadi-extra', help='stadi-wikipedia.json: anno e capienza degli stadi che su Wikidata non li hanno')
    ap.add_argument('--out', default='generated/wikidata-clubs')
    ap.add_argument('--selftest', action='store_true')
    a = ap.parse_args()
    if a.selftest:
        selftest()
    else:
        dati = json.load(open(a.input, encoding='utf-8'))
        colori = {}
        for f in (a.colori or []):
            colori.update(json.load(open(f, encoding='utf-8')))
        extra = json.load(open(a.stadi_extra, encoding='utf-8')) if a.stadi_extra else None
        club, stadi = costruisci(dati, colori, extra)
        m = scrivi(club, stadi, a.out)
        print(f"Versione {m['versione']}: {len(club)} club e {len(stadi)} stadi completi, {sum(f['byte'] for f in m['file']) / 1e6:.2f} MB")
