#!/usr/bin/env python3
"""Prepara i pacchetti di giocatori per l'app a partire da giocatori-puliti.json.

Uso:
    python costruisci.py giocatori-puliti.json --out pacchetto.json
    python costruisci.py giocatori-puliti.json --tetto JP=150 --tetto BR=1500 --out pacchetto.json

Cosa fa:
  - applica un tetto per Paese (di default JP=150), tenendo i piu' noti (piu' pagine Wikipedia);
  - aggiunge a ogni giocatore i campi `era` (decennio di nascita), `attivoDal` e `attivoAl`
    (primo e ultimo anno di club) e `decenni` (decenni in cui ha giocato);
  - ricalcola la difficolta' con soglie regolabili;
  - stampa un riepilogo (per difficolta', per decennio di attivita', per Paese).
"""
import argparse
import collections
import json
import sys

TETTI_DEFAULT = {'JP': 150}


def anni_attivita(p):
    """Primo e ultimo anno con un club (ignora i periodi senza date)."""
    inizi = [c['from'] for c in p['clubs'] if c.get('from')]
    fini = [c['to'] for c in p['clubs'] if c.get('to')]
    if not inizi:
        return None, None
    dal = min(inizi)
    al = max(fini) if fini else max(inizi)
    return dal, max(al, dal)


def difficolta(links, soglia_iconic, soglia_known, soglia_hard):
    if links >= soglia_iconic:
        return 'iconic'
    if links >= soglia_known:
        return 'known'
    if links >= soglia_hard:
        return 'hard'
    return 'expert'


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('input')
    ap.add_argument('--out', default='pacchetto.json')
    ap.add_argument('--tetto', action='append', default=[],
                    help='tetto per Paese, es. JP=150 (ripetibile)')
    ap.add_argument('--iconic', type=int, default=60)
    ap.add_argument('--known', type=int, default=25)
    ap.add_argument('--hard', type=int, default=10)
    args = ap.parse_args()

    tetti = dict(TETTI_DEFAULT)
    for t in args.tetto:
        k, v = t.split('=')
        tetti[k.strip().upper()] = int(v)

    with open(args.input, encoding='utf-8') as f:
        persone = json.load(f)

    persone.sort(key=lambda p: p.get('links', 0), reverse=True)
    contati = collections.Counter()
    tenuti, scartati_tetto = [], 0
    for p in persone:
        paese = p.get('nationality')
        tetto = tetti.get(paese)
        if tetto is not None and contati[paese] >= tetto:
            scartati_tetto += 1
            continue
        contati[paese] += 1
        dal, al = anni_attivita(p)
        if dal is None:
            continue
        p['attivoDal'], p['attivoAl'] = dal, al
        p['decenni'] = sorted({d * 10 for d in range(dal // 10, al // 10 + 1)})
        p['era'] = (p['birthYear'] // 10 * 10) if p.get('birthYear') else None
        p['difficulty'] = difficolta(p.get('links', 0), args.iconic, args.known, args.hard)
        tenuti.append(p)

    with open(args.out, 'w', encoding='utf-8') as f:
        json.dump(tenuti, f, ensure_ascii=False, separators=(',', ':'))

    print(f'{len(tenuti)} giocatori salvati in {args.out} (tolti per tetto: {scartati_tetto})')
    print('difficolta:', dict(collections.Counter(p['difficulty'] for p in tenuti)))
    attivi = collections.Counter(d for p in tenuti for d in p['decenni'])
    print('attivi per decennio:', sorted(attivi.items()))
    print('paesi:', collections.Counter(p.get('nationality') for p in tenuti).most_common(15))
    gb = sum(1 for p in tenuti if p.get('nationality') == 'GB')
    print(f'nazionalita GB generica da correggere: {gb}')
    senza = sum(1 for p in tenuti if not p.get('position'))
    print(f'senza ruolo: {senza}')


if __name__ == '__main__':
    sys.exit(main())
