#!/usr/bin/env python3
"""Passo 1 per club e stadi: scopre i campionati su Wikidata, con identificativo e numero di club.

Non indovina nulla a memoria: per ogni Paese chiede a Wikidata quali campionati hanno almeno 6 club attuali,
cosi' scegliamo insieme quali usare (prima e seconda divisione) leggendo la tabella.

Uso:
    python campionati.py                       # tutti i Paesi della lista
    python campionati.py --paesi IT GB CH AT   # solo alcuni
    python campionati.py --out campionati-candidati.json

Poi incolla la tabella stampata (o mandami campionati-candidati.json): preparo campionati.json con quelli scelti
e si lancia club_stadi.py.
"""
import argparse
import json
import sys

from extract import sparql, val, qid

# Paese -> identificativo Wikidata dello Stato. Il Regno Unito comprende Inghilterra, Scozia, Galles e Irlanda del Nord.
PAESI = {
    'IT': 'Q38', 'GB': 'Q145', 'ES': 'Q29', 'DE': 'Q183', 'FR': 'Q142', 'PT': 'Q45', 'NL': 'Q55', 'BE': 'Q31',
    'TR': 'Q43', 'CH': 'Q39', 'AT': 'Q40', 'BR': 'Q155', 'AR': 'Q414', 'US': 'Q30', 'MX': 'Q96',
}


def query(stato, minimo):
    return (
        'SELECT ?league ?leagueLabel (COUNT(DISTINCT ?club) AS ?n) WHERE { '
        f'?club wdt:P17 wd:{stato} ; p:P118 ?st . '
        '?st ps:P118 ?league . FILTER NOT EXISTS { ?st pq:P582 ?fine } '
        'SERVICE wikibase:label { bd:serviceParam wikibase:language "en,it". } '
        f'}} GROUP BY ?league ?leagueLabel HAVING (COUNT(DISTINCT ?club) >= {minimo}) ORDER BY DESC(?n)')


def leggi(righe):
    """Righe SPARQL -> [{'qid', 'nome', 'club'}], dal campionato con piu' club al meno."""
    out = [{'qid': qid(val(r, 'league')), 'nome': val(r, 'leagueLabel') or '', 'club': int(val(r, 'n') or 0)} for r in righe]
    return sorted(out, key=lambda x: -x['club'])


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--paesi', nargs='*', default=list(PAESI), help='codici Paese (default: tutti)')
    ap.add_argument('--minimo', type=int, default=6, help='club attuali minimi per elencare un campionato')
    ap.add_argument('--out', default='campionati-candidati.json')
    args = ap.parse_args()

    risultato = {}
    for paese in args.paesi:
        if paese not in PAESI:
            print(f'Paese sconosciuto: {paese} (validi: {", ".join(PAESI)})', file=sys.stderr)
            continue
        try:
            righe = sparql(query(PAESI[paese], args.minimo))
        except Exception as e:  # un Paese che non risponde non ferma gli altri
            print(f'{paese}: errore ({e})', file=sys.stderr)
            continue
        risultato[paese] = leggi(righe)
        print(f'\n{paese} ({PAESI[paese]})')
        for c in risultato[paese]:
            print(f"  {c['qid']:<11} {c['club']:>3} club  {c['nome']}")
    with open(args.out, 'w', encoding='utf-8') as f:
        json.dump(risultato, f, ensure_ascii=False, indent=1)
    print(f'\nSalvato {args.out}')


def selftest():
    righe = [{'league': {'value': 'http://www.wikidata.org/entity/Q1'}, 'leagueLabel': {'value': 'Serie B'}, 'n': {'value': '20'}},
             {'league': {'value': 'http://www.wikidata.org/entity/Q2'}, 'leagueLabel': {'value': 'Serie A'}, 'n': {'value': '21'}}]
    r = leggi(righe)
    assert [c['qid'] for c in r] == ['Q2', 'Q1'] and r[0]['club'] == 21, r
    assert 'wd:Q38' in query('Q38', 6) and 'HAVING (COUNT(DISTINCT ?club) >= 6)' in query('Q38', 6)
    print('OK')


if __name__ == '__main__':
    if '--selftest' in sys.argv:
        selftest()
    else:
        sys.exit(main())
