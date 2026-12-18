#!/usr/bin/env python3
"""Crea src/data/oggi.json: per ogni giorno del calendario i calciatori piu' noti nati quel giorno ("accadde oggi").
Uso: python scripts/genera_oggi.py   (legge assets/data/wikidata-players: giocatori-base, giocatori-esperti, bio)"""
import json, os
base = os.path.join(os.path.dirname(__file__), '..')
d = os.path.join(base, 'assets/data/wikidata-players')
carica = lambda f: json.load(open(os.path.join(d, f), encoding='utf-8'))
bio = carica('bio.json')
giocatori = {g['i']: g for g in carica('giocatori-esperti.json')}
giocatori.update({g['i']: g for g in carica('giocatori-base.json')})
giorni = {}
for q, b in bio.items():
    g = giocatori.get(q)
    data = b[5] if len(b) > 5 else None
    if not g or not data or len(data) != 10:
        continue
    y = int(data[:4])
    if y > 2000:
        continue
    giorni.setdefault(data[5:], []).append((g.get('l', 0), {'y': y, 'q': q, 'n': {'en': g['n']}}))
out = {k: [e for _, e in sorted(l, key=lambda t: -t[0])[:4]] for k, l in giorni.items()}
dest = os.path.join(base, 'src/data/oggi.json')
json.dump(out, open(dest, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'), sort_keys=True)
print(f'{len(out)} giorni coperti su 366, {sum(len(v) for v in out.values())} fatti -> {dest}')
