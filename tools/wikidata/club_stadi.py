#!/usr/bin/env python3
"""Passo 2: estrae da Wikidata i club e gli stadi dei campionati scelti.

Uso:
    python club_stadi.py --campionati campionati.json --out club-stadi.json
    python club_stadi.py --selftest

campionati.json e' una lista (la prepariamo insieme dopo campionati.py):
    [ {"qid": "Q15804", "paese": "IT", "nome": "Serie A", "livello": 1}, ... ]
`paese` e' il codice mostrato nel quiz (anche GB-ENG, GB-SCT, GB-WLS, GB-NIR); `livello` 1 = prima divisione, 2 = seconda.

Indizi del quiz (4 per ognuno):
    club:  anno di fondazione, colori, campionato, citta'
    stadio: anno di apertura, capienza, campionato, citta'
Si estrae solo cio' che Wikidata ha: il rapporto finale dice quanti club e stadi hanno tutti e 4 gli indizi
(solo quelli possono finire nel quiz).

Scelte da sapere:
  - club: solo quelli ancora in attivita' (senza data di scioglimento) e ancora nel campionato (nessuna data di fine);
  - un club in piu' campionati si tiene nel livello piu' alto;
  - citta': per il club la sede (P159), altrimenti la citta' del suo stadio; per lo stadio la citta' del suo club
    (la voce dello stadio a volte indica solo un quartiere), altrimenti la propria;
  - nome breve del club: nome breve di Wikidata se non e' una sigla, altrimenti il nome ripulito come in nomi_club.py.
"""
import argparse
import collections
import json
import sys

from extract import sparql, val, qid, year
from nomi_club import abbrevia, scegli_breve

FONTE = 'Wikidata (CC0 1.0), https://www.wikidata.org'
BATCH_STADI = 80


def query_club(lega):
    return (
        'SELECT ?club ?clubLabel ?inc ?stad ?col ?colLabel ?hq ?hqLabel ?hqIt ?links ?short (LANG(?short) AS ?sl) WHERE { '
        f'?club p:P118 ?st . ?st ps:P118 wd:{lega} . FILTER NOT EXISTS {{ ?st pq:P582 ?fine }} '
        'FILTER NOT EXISTS { ?club wdt:P576 ?sciolto } '
        '?club wdt:P31/wdt:P279* wd:Q476028 . '  # solo club di calcio (senza questo entrano anche calciatori e squadre di altri sport)
        'OPTIONAL { ?club wdt:P571 ?inc } OPTIONAL { ?club wdt:P115 ?stad } OPTIONAL { ?club wdt:P6364|wdt:P462 ?col } '
        'OPTIONAL { ?club wdt:P159 ?hq . OPTIONAL { ?hq rdfs:label ?hqIt FILTER(LANG(?hqIt) = "it") } } '
        'OPTIONAL { ?club wdt:P1813 ?short } ?club wikibase:sitelinks ?links . '
        'SERVICE wikibase:label { bd:serviceParam wikibase:language "en". } }')


def query_stadi(ids):
    valori = ' '.join('wd:' + i for i in ids)
    return (
        'SELECT ?s ?sLabel ?cap ?open ?inc ?city ?cityLabel ?cityIt WHERE { '
        f'VALUES ?s {{ {valori} }} '
        'OPTIONAL { ?s wdt:P1083 ?cap } OPTIONAL { ?s wdt:P1619 ?open } OPTIONAL { ?s wdt:P571 ?inc } '
        'OPTIONAL { ?s wdt:P131 ?city . OPTIONAL { ?city rdfs:label ?cityIt FILTER(LANG(?cityIt) = "it") } } '
        'SERVICE wikibase:label { bd:serviceParam wikibase:language "en". } }')


def leggi_club(righe, lega):
    """Righe SPARQL di un campionato -> {idClub: club}. Le righe duplicate (piu' colori, piu' stadi) si uniscono."""
    club = {}
    brevi = collections.defaultdict(list)
    for r in righe:
        cid = qid(val(r, 'club'))
        c = club.setdefault(cid, {
            'id': cid, 'nome': val(r, 'clubLabel') or '', 'paese': lega['paese'], 'campionato': lega['qid'],
            'campionatoNome': lega['nome'], 'livello': lega.get('livello'), 'fondato': None, 'colori': [],
            'citta': None, 'cittaIt': None, 'stadioId': None, 'links': int(val(r, 'links') or 0),
        })
        anno = year(val(r, 'inc'))
        if anno and (c['fondato'] is None or anno < c['fondato']):
            c['fondato'] = anno
        colore = (val(r, 'colLabel') or '').strip().lower()
        if colore and not colore.startswith('q') and colore not in c['colori']:
            c['colori'].append(colore)
        if val(r, 'stad') and not c['stadioId']:
            c['stadioId'] = qid(val(r, 'stad'))
        if val(r, 'hqLabel') and not c['citta']:
            c['citta'] = val(r, 'hqLabel')
            c['cittaIt'] = val(r, 'hqIt')
        if val(r, 'short'):
            brevi[cid].append((val(r, 'sl') or '', val(r, 'short')))
    for cid, c in club.items():
        c['breve'] = scegli_breve(brevi.get(cid, [])) or abbrevia(c['nome'])
    return club


def leggi_stadi(righe):
    """Righe SPARQL degli stadi -> {idStadio: stadio}."""
    stadi = {}
    for r in righe:
        sid = qid(val(r, 's'))
        s = stadi.setdefault(sid, {'id': sid, 'nome': val(r, 'sLabel') or '', 'aperto': None, 'capienza': None, 'citta': None, 'cittaIt': None})
        anno = year(val(r, 'open')) or year(val(r, 'inc'))
        if anno and (s['aperto'] is None or anno < s['aperto']):
            s['aperto'] = anno
        if val(r, 'cap'):
            try:
                cap = int(float(val(r, 'cap')))
                s['capienza'] = max(s['capienza'] or 0, cap)  # se ci sono piu' valori (ampliamenti) il piu' recente e' di solito il piu' grande
            except ValueError:
                pass
        if val(r, 'cityLabel') and not s['citta']:
            s['citta'] = val(r, 'cityLabel')
            s['cittaIt'] = val(r, 'cityIt')
    return stadi


def unisci(club, stadi):
    """Tiene ogni club nel campionato di livello piu' alto, collega gli stadi ai club e completa le citta'."""
    migliori = {}
    for c in club:
        vecchio = migliori.get(c['id'])
        if vecchio is None or (c.get('livello') or 99) < (vecchio.get('livello') or 99):
            migliori[c['id']] = c
    club = list(migliori.values())
    per_stadio = collections.defaultdict(list)
    for c in club:
        if c['stadioId']:
            per_stadio[c['stadioId']].append(c)
    out_stadi = []
    for sid, ospiti in per_stadio.items():
        s = dict(stadi.get(sid) or {'id': sid, 'nome': '', 'aperto': None, 'capienza': None, 'citta': None, 'cittaIt': None})
        ospiti.sort(key=lambda c: (c.get('livello') or 99, -c['links']))
        principale = ospiti[0]
        # citta' del club principale: e' piu' affidabile di quella dello stadio, che a volte e' un quartiere
        if principale['citta']:
            s['citta'], s['cittaIt'] = principale['citta'], principale['cittaIt']
        s.update({'paese': principale['paese'], 'campionato': principale['campionato'],
                  'campionatoNome': principale['campionatoNome'], 'livello': principale['livello'], 'club': [c['id'] for c in ospiti]})
        out_stadi.append(s)
    stadi_per_id = {s['id']: s for s in out_stadi}
    for c in club:
        if not c['citta'] and c['stadioId'] in stadi_per_id:
            c['citta'] = stadi_per_id[c['stadioId']]['citta']
            c['cittaIt'] = stadi_per_id[c['stadioId']]['cittaIt']
    return club, out_stadi


def completo_club(c):
    return bool(c['fondato'] and c['colori'] and c['campionatoNome'] and c['citta'])


def completo_stadio(s):
    return bool(s.get('aperto') and s.get('capienza') and s.get('campionatoNome') and s.get('citta') and s.get('nome'))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--campionati', default='campionati.json')
    ap.add_argument('--out', default='club-stadi.json')
    ap.add_argument('--per-lega', type=int, default=30, help='quanti club tenere per campionato (i piu noti): scarta i club storici senza data di fine')
    ap.add_argument('--colori', help='file JSON {idClub: ["bianco", "rosso"]} per completare i colori mancanti a mano')
    args = ap.parse_args()
    manuali = json.load(open(args.colori, encoding='utf-8')) if args.colori else {}
    with open(args.campionati, encoding='utf-8') as f:
        leghe = json.load(f)

    tutti_club = []
    for lega in leghe:
        print(f"{lega['paese']} {lega['nome']} ({lega['qid']})...")
        club = leggi_club(sparql(query_club(lega['qid'])), lega)
        scelti = sorted(club.values(), key=lambda c: -c['links'])[:args.per_lega]
        print(f'  {len(club)} club, tenuti i {len(scelti)} piu noti')
        tutti_club.extend(scelti)
    for c in tutti_club:
        if c['id'] in manuali:
            c['colori'] = manuali[c['id']]

    ids_stadi = sorted({c['stadioId'] for c in tutti_club if c['stadioId']})
    stadi = {}
    for i in range(0, len(ids_stadi), BATCH_STADI):
        stadi.update(leggi_stadi(sparql(query_stadi(ids_stadi[i:i + BATCH_STADI]))))
        print(f'  stadi {min(i + BATCH_STADI, len(ids_stadi))}/{len(ids_stadi)}')

    club, out_stadi = unisci(tutti_club, stadi)
    club.sort(key=lambda c: (c['paese'], c.get('livello') or 99, -c['links']))
    out_stadi.sort(key=lambda s: (s['paese'], s.get('livello') or 99, s['nome']))
    with open(args.out, 'w', encoding='utf-8') as f:
        json.dump({'fonte': FONTE, 'campionati': leghe, 'club': club, 'stadi': out_stadi}, f, ensure_ascii=False, indent=1)

    c_ok = [c for c in club if completo_club(c)]
    s_ok = [s for s in out_stadi if completo_stadio(s)]
    print(f'\nSalvato {args.out}: {len(club)} club ({len(c_ok)} con tutti e 4 gli indizi), {len(out_stadi)} stadi ({len(s_ok)} con tutti e 4)')
    print('Club completi per campionato:', dict(collections.Counter(f"{c['paese']} {c['campionatoNome']}" for c in c_ok)))
    print('Mancano -> fondazione:', sum(1 for c in club if not c['fondato']), '| colori:', sum(1 for c in club if not c['colori']),
          '| citta:', sum(1 for c in club if not c['citta']), '| stadio:', sum(1 for c in club if not c['stadioId']))
    senza_colori = [c for c in club if not c['colori'] and c['fondato'] and c['citta']]
    print('Club noti a cui mancano SOLO i colori (da completare a mano):', [(c['id'], c['breve']) for c in senza_colori[:60]])
    print('Stadi: senza anno', sum(1 for s in out_stadi if not s.get('aperto')), '| senza capienza', sum(1 for s in out_stadi if not s.get('capienza')))


def selftest():
    def r(**kw):
        return {k: {'value': v} for k, v in kw.items()}
    lega_a = {'qid': 'Q1', 'paese': 'IT', 'nome': 'Serie A', 'livello': 1}
    lega_b = {'qid': 'Q2', 'paese': 'IT', 'nome': 'Serie B', 'livello': 2}
    righe = [
        r(club='http://x/Q10', clubLabel='Football Club Alfa', inc='1899-12-16T00:00:00Z', stad='http://x/Q50', col='http://x/Q9', colLabel='red',
          hq='http://x/Q60', hqLabel='Alfaville', hqIt='Alfaville', links='80', short='FCA', sl='it'),
        r(club='http://x/Q10', clubLabel='Football Club Alfa', inc='1900-01-01T00:00:00Z', stad='http://x/Q50', col='http://x/Q8', colLabel='Black',
          links='80'),
        r(club='http://x/Q11', clubLabel='Beta Calcio', links='40', stad='http://x/Q50', colLabel='Q123'),
    ]
    club = leggi_club(righe, lega_a)
    a = club['Q10']
    assert a['fondato'] == 1899 and a['colori'] == ['red', 'black'] and a['citta'] == 'Alfaville' and a['stadioId'] == 'Q50', a
    assert a['breve'] == 'Alfa', a['breve']          # la sigla "FCA" si scarta, "Football Club " si toglie
    assert club['Q11']['colori'] == [], club['Q11']   # etichetta non risolta (Q123) scartata
    # lo stesso club compare anche in Serie B: resta nella A
    doppio = leggi_club([r(club='http://x/Q10', clubLabel='Football Club Alfa', links='80')], lega_b)
    stadi = leggi_stadi([
        r(s='http://x/Q50', sLabel='Stadio Uno', cap='40000', open='1930-05-05T00:00:00Z', cityLabel='Quartiere Nord'),
        r(s='http://x/Q50', sLabel='Stadio Uno', cap='52000', cityLabel='Quartiere Nord'),
    ])
    assert stadi['Q50']['capienza'] == 52000 and stadi['Q50']['aperto'] == 1930, stadi
    cl, st = unisci(list(club.values()) + list(doppio.values()), stadi)
    assert len(cl) == 2 and [c['campionatoNome'] for c in cl if c['id'] == 'Q10'] == ['Serie A'], cl
    s = st[0]
    assert s['citta'] == 'Alfaville' and s['club'] == ['Q10', 'Q11'] and s['campionatoNome'] == 'Serie A', s
    assert completo_stadio(s) and completo_club(a) and not completo_club(club['Q11'])
    assert 'wd:Q15804' in query_club('Q15804') and 'wd:Q1 wd:Q2' in query_stadi(['Q1', 'Q2'])
    print('OK')


if __name__ == '__main__':
    if '--selftest' in sys.argv:
        selftest()
    else:
        sys.exit(main())
