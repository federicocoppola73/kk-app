#!/usr/bin/env python3
"""Sostituisce la nazionalita generica 'GB' con Inghilterra, Scozia, Galles o Irlanda del Nord.

Uso:
    python correggi_gb.py pacchetto-breve.json --out pacchetto-finale.json

Per ogni giocatore con nazionalita 'GB' guarda il luogo di nascita su Wikidata (P19) e risale
le divisioni amministrative (P131) fino a uno dei quattro Paesi. Chi non si risolve resta 'GB'.
"""
import argparse
import collections
import json
import sys

from extract import sparql, val, qid

# Correzioni manuali (nome, anno di nascita) -> nazionalita, per chi non nasce nel Regno Unito.
# Da rivedere: l'elenco e' compilato a mano dalla conoscenza generale, non da Wikidata.
MANUALI = {
    ('Folarin Balogun', 2001): 'US',
    ('Lukas Nmecha', 1998): 'DE',
    ('Adam Davies', 1992): 'GB-WLS',
    ('Leroy Lita', 1984): 'GB-WLS',
    ('Nahki Wells', 1990): 'BM',
    ('Axel Tuanzebe', 1997): 'GB-ENG',
    ('Fabrice Muamba', 1988): 'GB-ENG',
    ('Nedum Onuoha', 1986): 'GB-ENG',
    ('Eniola Aluko', 1987): 'GB-ENG',
    ('Rolando Aarons', 1995): 'GB-ENG',
    ('Brendan Galloway', 1996): 'GB-ENG',
}

PAESI = {'Q21': 'GB-ENG', 'Q22': 'GB-SCT', 'Q25': 'GB-WLS', 'Q26': 'GB-NIR'}


def query(ids):
    valori = ' '.join('wd:' + i for i in ids)
    return ('SELECT DISTINCT ?p ?n WHERE { VALUES ?p { %s } ?p wdt:P19 ?b . '
            '?b wdt:P131* ?n . VALUES ?n { wd:Q21 wd:Q22 wd:Q25 wd:Q26 } }' % valori)


def risolvi(righe):
    """righe: [(id_giocatore, id_paese)] -> {id_giocatore: codice}. Se ce ne sono piu di uno, non si decide."""
    trovati = collections.defaultdict(set)
    for pid, nid in righe:
        if nid in PAESI:
            trovati[pid].add(PAESI[nid])
    return {pid: next(iter(c)) for pid, c in trovati.items() if len(c) == 1}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('input')
    ap.add_argument('--out', default='pacchetto-finale.json')
    ap.add_argument('--batch', type=int, default=100)
    args = ap.parse_args()

    with open(args.input, encoding='utf-8') as f:
        persone = json.load(f)

    da_correggere = [p['id'] for p in persone if p.get('nationality') == 'GB']
    print(f'{len(da_correggere)} giocatori con nazionalita GB generica')

    righe = []
    for i in range(0, len(da_correggere), args.batch):
        chunk = da_correggere[i:i + args.batch]
        for r in sparql(query(chunk)):
            righe.append((qid(val(r, 'p')), qid(val(r, 'n'))))
        print(f'  {min(i + args.batch, len(da_correggere))}/{len(da_correggere)}')

    mappa = risolvi(righe)
    for p in persone:
        if p['id'] in mappa:
            p['nationality'] = mappa[p['id']]

    for p in persone:
        if p.get('nationality') == 'GB' and (p['name'], p.get('birthYear')) in MANUALI:
            p['nationality'] = MANUALI[(p['name'], p.get('birthYear'))]

    with open(args.out, 'w', encoding='utf-8') as f:
        json.dump(persone, f, ensure_ascii=False, separators=(',', ':'))

    resto = sum(1 for p in persone if p.get('nationality') == 'GB')
    print(f'Corretti {len(mappa)}, ancora GB: {resto}. Salvato {args.out}')
    print('Per Paese:', dict(collections.Counter(mappa.values())))


def selftest():
    r = risolvi([('Q1', 'Q22'), ('Q2', 'Q21'), ('Q2', 'Q22'), ('Q3', 'Q25'), ('Q4', 'Q999')])
    assert r == {'Q1': 'GB-SCT', 'Q3': 'GB-WLS'}, r
    print('OK')


if __name__ == '__main__':
    if '--selftest' in sys.argv:
        selftest()
    else:
        sys.exit(main())
