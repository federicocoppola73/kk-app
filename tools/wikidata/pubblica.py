#!/usr/bin/env python3
"""Prepara i file da pubblicare su GitHub (scaricati dall'app on demand, come le audioguide).

Uso:
    python pubblica.py pacchetto-finale.json --out ../kk-data/generated/wikidata-players
    python pubblica.py allenatori-finale.json --nome allenatori --out ../kk-data/generated/wikidata-coaches

Scrive nella cartella di destinazione:
  club.json               { idClub: [nomeBreve, codicePaese] }   (una volta sola per tutti)
  giocatori-base.json     giocatori iconic + known   (basta per il gioco normale)
  giocatori-esperti.json  giocatori hard + expert    (livelli difficili)
  (con --nome allenatori i file si chiamano allenatori-base.json e allenatori-esperti.json)
  manifest.json           versione, data, conteggi, fonte e, per ogni file, byte e sha256

Giocatore compatto:
  { i: id Wikidata, n: nome, b: anno di nascita, c: nazionalita, r: ruolo, d: difficolta (i/k/h/e),
    l: numero di pagine Wikipedia, k: [[idClub, dal, al (null = in corso), prestito 0/1], ...] }

La versione e' un hash del contenuto: cambia solo se cambiano i dati.
Ultima rete di sicurezza: toglie periodi che non sono club e sostituisce i nomi brevi che sono sigle.
"""
import argparse
import datetime
import hashlib
import json
import os
import sys

from nomi_club import abbrevia, e_sigla
from pulisci import non_club

FONTE = 'Wikidata (CC0 1.0), https://www.wikidata.org'


def compatta(persone):
    club, out = {}, []
    for p in persone:
        stint = []
        for c in p['clubs']:
            if non_club(c):
                continue
            cid = c.get('id') or 'x' + hashlib.sha1(c['name'].encode('utf-8')).hexdigest()[:8]
            nome = c.get('short') or abbrevia(c['name'])
            if e_sigla(nome):
                nome = abbrevia(c['name'])
            club.setdefault(cid, [nome, c.get('country')])
            stint.append([cid, c.get('from'), c.get('to'), 1 if c.get('loan') else 0])
        if not stint:
            continue
        out.append({'i': p['id'], 'n': p['name'], 'b': p.get('birthYear'), 'c': p.get('nationality'),
                    'r': p.get('position'), 'd': (p.get('difficulty') or 'hard')[0],
                    'l': p.get('links', 0), 'k': stint})
    return club, out


def scrivi(cartella, nome, dati):
    testo = json.dumps(dati, ensure_ascii=False, separators=(',', ':')).encode('utf-8')
    with open(os.path.join(cartella, nome), 'wb') as f:
        f.write(testo)
    return {'nome': nome, 'byte': len(testo), 'sha256': hashlib.sha256(testo).hexdigest()}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('input')
    ap.add_argument('--out', default='data/calcio')
    ap.add_argument('--nome', default='giocatori', choices=['giocatori', 'allenatori'],
                    help="prefisso dei file: giocatori-base.json ... oppure allenatori-base.json ...")
    args = ap.parse_args()

    with open(args.input, encoding='utf-8') as f:
        persone = json.load(f)
    club, giocatori = compatta(persone)
    base = [g for g in giocatori if g['d'] in ('i', 'k')]
    esperti = [g for g in giocatori if g['d'] not in ('i', 'k')]

    os.makedirs(args.out, exist_ok=True)
    file = [scrivi(args.out, 'club.json', club),
            scrivi(args.out, f'{args.nome}-base.json', base),
            scrivi(args.out, f'{args.nome}-esperti.json', esperti)]
    versione = hashlib.sha256(''.join(x['sha256'] for x in file).encode()).hexdigest()[:12]
    manifest = {'versione': versione, 'creato': datetime.date.today().isoformat(), 'fonte': FONTE,
                'giocatori': {'base': len(base), 'esperti': len(esperti)}, 'club': len(club), 'file': file}
    with open(os.path.join(args.out, 'manifest.json'), 'w', encoding='utf-8') as f:
        json.dump(manifest, f, ensure_ascii=False, indent=1)
    tot = sum(x['byte'] for x in file)
    print(f'Versione {versione}: {len(base)} giocatori base + {len(esperti)} esperti, {len(club)} club, {tot / 1e6:.2f} MB totali')
    for x in file:
        print(f"  {x['nome']}: {x['byte'] / 1e6:.2f} MB")


def selftest():
    prova = [{'id': 'Q1', 'name': 'A', 'birthYear': 1980, 'nationality': 'IT', 'position': 'forward', 'links': 70, 'difficulty': 'iconic',
              'clubs': [{'id': 'Q10', 'name': 'FC Barcelona', 'short': 'FCB', 'country': 'ES', 'from': 2000, 'to': 2005, 'loan': False},
                        {'id': 'Q11', 'name': "English Schools' Football Association", 'short': 'ESFA', 'country': 'GB', 'from': 1990, 'to': 1991},
                        {'id': 'Q12', 'name': 'Cruzeiro E.C.', 'short': 'Cruzeiro E.C', 'country': 'BR', 'from': 2005, 'to': None, 'loan': True}]},
             {'id': 'Q2', 'name': 'B', 'birthYear': 1970, 'nationality': 'DE', 'position': None, 'links': 20, 'difficulty': 'hard',
              'clubs': [{'id': 'Q11', 'name': "English Schools' Football Association", 'country': 'GB', 'from': 1990, 'to': 1991}]}]
    club, out = compatta(prova)
    assert len(out) == 1 and out[0]['d'] == 'i', out
    assert club == {'Q10': ['Barcelona', 'ES'], 'Q12': ['Cruzeiro', 'BR']}, club
    assert out[0]['k'] == [['Q10', 2000, 2005, 0], ['Q12', 2005, None, 1]], out[0]['k']
    print('OK')


if __name__ == '__main__':
    if '--selftest' in sys.argv:
        selftest()
    else:
        sys.exit(main())
