"""Unisce più file di carriere (extract.py) sommando le panchine della stessa persona.
Serve per allenatori: una parte delle panchine sta su un lato di Wikidata (P6087), una parte sull'altro (P286).
Uso:  python unisci_carriere.py allenatori.json allenatori-2.json allenatori-club.json --out allenatori-uniti.json
- stessa persona (identificativo Wikidata): si sommano i periodi, senza doppioni
- stesso club con date uguali o che si sovrappongono quasi: si tiene il periodo più preciso (con anno di fine)
- si tengono i dati anagrafici del file dove la persona ha più club
Poi proseguire con pulisci.py / costruisci.py come al solito."""
import argparse, json

def periodo_simile(a, b):
    """Stesso club e stesso inizio (o inizio entro 1 anno con fine compatibile): è lo stesso periodo."""
    if a['id'] != b['id']:
        return False
    if a['from'] == b['from']:
        return True
    if abs(a['from'] - b['from']) <= 1:
        ta, tb = a['to'], b['to']
        return ta is None or tb is None or abs(ta - tb) <= 1
    return False

def unisci(liste):
    persone = {}
    for lista in liste:
        for p in lista:
            q = persone.get(p['id'])
            if not q:
                persone[p['id']] = json.loads(json.dumps(p))
                continue
            base, altro = (q, p) if len(q['clubs']) >= len(p['clubs']) else (p, q)
            base = json.loads(json.dumps(base))
            for c in altro['clubs']:
                dup = next((x for x in base['clubs'] if periodo_simile(x, c)), None)
                if dup:
                    if dup['to'] is None and c['to'] is not None:
                        dup['to'] = c['to']
                    continue
                base['clubs'].append(json.loads(json.dumps(c)))
            base['clubs'].sort(key=lambda s: (s['from'], s['to'] if s['to'] is not None else 9999, s['name']))
            if not base.get('nationality') and altro.get('nationality'):
                base['nationality'] = altro['nationality']
            base['links'] = max(base['links'], altro['links'])
            persone[p['id']] = base
    out = sorted(persone.values(), key=lambda x: -x['links'])
    return out

def selftest():
    a = [dict(id='Q1', name='Mister', birthYear=1950, nationality='IT', position='', links=40, difficulty='known',
              clubs=[dict(id='C1', name='A', country='IT', flag='', **{'from': 1990}, to=1993, loan=False),
                     dict(id='C2', name='B', country='IT', flag='', **{'from': 1993}, to=None, loan=False)])]
    b = [dict(id='Q1', name='Mister', birthYear=1950, nationality='', position='', links=41, difficulty='known',
              clubs=[dict(id='C2', name='B', country='IT', flag='', **{'from': 1993}, to=1996, loan=False),
                     dict(id='C3', name='C', country='ES', flag='', **{'from': 1996}, to=1999, loan=False)]),
         dict(id='Q2', name='Altro', birthYear=1960, nationality='ES', position='', links=9, difficulty='expert',
              clubs=[dict(id='C3', name='C', country='ES', flag='', **{'from': 2000}, to=2001, loan=False)])]
    out = unisci([a, b])
    m = next(p for p in out if p['id'] == 'Q1')
    assert [c['id'] for c in m['clubs']] == ['C1', 'C2', 'C3'], m
    assert m['clubs'][1]['to'] == 1996 and m['links'] == 41 and len(out) == 2
    print('selftest ok')

if __name__ == '__main__':
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('files', nargs='*')
    ap.add_argument('--out', default='carriere-unite.json')
    ap.add_argument('--selftest', action='store_true')
    a = ap.parse_args()
    if a.selftest: selftest()
    else:
        liste = [json.load(open(f, encoding='utf-8')) for f in a.files]
        out = unisci(liste)
        json.dump(out, open(a.out, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
        print(f'{sum(len(l) for l in liste)} carriere in ingresso, {len(out)} persone in {a.out}; con 3+ club: {sum(1 for p in out if len({c["name"] for c in p["clubs"]}) >= 3)}')
