#!/usr/bin/env python3
"""
Pulizia finale dei file prodotti da extract.py, senza rifare l'estrazione.
Uso:  python pulisci.py giocatori.json giocatori-1988.json --out giocatori-puliti.json
- unisce più file (tiene una sola volta ogni persona, per identificativo Wikidata)
- toglie i periodi impossibili (inizio prima della nascita, come Desailly al Nantes nel 1958)
- toglie chi non è un calciatore (lista ESCLUSI) e chi resta senza club
- riordina dai più noti e stampa un riepilogo
"""
import argparse, collections, json, re

# Persone che su Wikidata risultano calciatori ma non lo sono davvero (si aggiorna a mano quando se ne trovano altre)
ESCLUSI = {'Jo Nesbø', 'Boyko Borissov'}
MIN_ANNI_ALL_INIZIO = 6  # un periodo non può iniziare prima dei 6 anni di età

# Periodi che non sono club: squadra "sconosciuta" (indirizzo genid), voci di stagione, etichette non risolte (Q123)
NON_CLUB = re.compile(r"^https?://|^(Template|Category|Wikipedia|File):|\b(men|women)'?s\s+(lacrosse|basketball|volleyball|hockey|rugby|baseball|softball|ice hockey|handball|water polo)\b|\bsquad$|\bReserves\s+and\s+Academy\b|\bseason\b|^\d{4}[–-]\d{2,4}\b|^Q\d+$|\b(men|women)'?s\s+soccer\b|\bcollege\s+soccer\b|\bTar\s+Heels\b|\bSchools?'?\s+(Football\s+)?Association", re.I)

def non_club(c):
    return bool(NON_CLUB.search(c.get('name') or ''))

def pulisci(persone):
    visti, out, tolti, periodi = set(), [], collections.Counter(), 0
    for p in persone:
        if p['id'] in visti:
            tolti['doppione'] += 1
            continue
        visti.add(p['id'])
        if p['name'] in ESCLUSI:
            tolti['non calciatore'] += 1
            continue
        nascita = p.get('birthYear') or 0
        club = [c for c in p['clubs'] if not non_club(c) and (not nascita or c['from'] >= nascita + MIN_ANNI_ALL_INIZIO)]
        periodi += len(p['clubs']) - len(club)
        if not club:
            tolti['senza club'] += 1
            continue
        out.append(dict(p, clubs=club))
    out.sort(key=lambda x: -x['links'])
    return out, tolti, periodi

if __name__ == '__main__':
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('files', nargs='+')
    ap.add_argument('--out', default='giocatori-puliti.json')
    a = ap.parse_args()
    tutti = []
    for f in a.files:
        tutti += json.load(open(f, encoding='utf-8'))
    out, tolti, periodi = pulisci(tutti)
    json.dump(out, open(a.out, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(f'{len(tutti)} letti, {len(out)} salvati in {a.out}. Tolti: {dict(tolti)}; periodi impossibili tolti: {periodi}')
    print('Per difficoltà:', dict(collections.Counter(p['difficulty'] for p in out)))
