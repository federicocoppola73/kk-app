#!/usr/bin/env python3
"""Secondo passo: commissario tecnico di ogni squadra (pagine delle rose) e classifica finale completa dei Mondiali.

Uso (dal proprio computer; serve competizioni-wikipedia.json accanto):
    python competizioni_squadre.py
    python competizioni_squadre.py --solo "FIFA World Cup"
    python competizioni_squadre.py --selftest

Per ogni edizione legge la pagina "<edizione> squads" (sezione per squadra con "Head coach: ...") e, per i Mondiali, la tabella
"Final ranking" della pagina dell'edizione. Scrive competizioni-squadre.json e competizioni-squadre-revisione.txt.
"""
import argparse, json, re, sys, time
from competizioni_wikipedia import voci, wikitesto, senza_rumore, pulisci_nome

COACH = re.compile(r"^[\s*']*(?:head\s+coach|coach|manager|head\s+manager)\b[\s':]*(.+)$", re.I | re.M)


def sezioni(testo):
    """Pagina delle rose -> [(titolo, testo)] per le intestazioni di livello 2-4."""
    parti = re.split(r'^(={2,4})\s*(.+?)\s*\1\s*$', testo, flags=re.M)
    out = []
    for i in range(1, len(parti) - 2, 3):
        out.append((parti[i + 1], parti[i + 2]))
    return out


def coach_per_squadra(testo):
    """{squadra: [ct...]}: intestazione = nome squadra, riga 'Head coach: ...' nella sezione."""
    out = {}
    for titolo, corpo in sezioni(testo or ''):
        m = COACH.search(senza_rumore(corpo))
        if not m:
            continue
        squadra = voci('[[' + titolo + ']]' if '[[' not in titolo and '{{' not in titolo else titolo)
        ct = voci(m.group(1), False)
        if squadra and ct:
            out.setdefault(squadra[0]['nome'], [x['nome'] for x in ct])
    return out


def celle(riga):
    c = []
    for pezzo in re.split(r'\n\s*[|!]|\|\||!!', '\n' + riga):
        pezzo = pezzo.strip()
        if not pezzo:
            continue
        # via gli attributi della cella ("align=left | ...", "scope=row | ...")
        pezzo = re.sub(r'^[^|\[\]{}\n]*\|(?!\|)', '', pezzo).strip()
        c.append(pezzo)
    return c


def classifica(testo):
    """Tabella 'Final ranking': [{pos, squadra}] (solo posizioni numeriche). Vuota se non si capisce."""
    m = re.search(r'^=+\s*Final (?:ranking|standings|tournament ranking)\s*=+\s*$', testo or '', re.I | re.M)
    if not m:
        return []
    i = testo.find('{|', m.end())
    j = testo.find('\n|}', i)
    if i < 0 or j < 0:
        return []
    out = []
    for riga in senza_rumore(testo[i:j]).split('\n|-')[1:]:
        c = celle(riga)
        pos = next((int(x) for x in c[:2] if re.fullmatch(r'\d{1,2}', x)), None)
        if pos is None:
            continue
        squadra = next((v[0]['nome'] for x in c if not re.fullmatch(r'[\d.,\s+\-−–]*', x) for v in [voci(x)] if v), None)
        if squadra:
            out.append({'pos': pos, 'squadra': squadra})
    return out


def selftest():
    t = """==Italy==
'''Head coach:''' {{flagicon|ITA}} [[Azeglio Vicini]]
{{Nat fs g player|no=1}}
==Argentina==
Coach: [[Carlos Bilardo]]
===Brazil===
'''Manager''': [[Sebastião Lazaroni]] <ref>x</ref>
==Notes==
nothing"""
    r = coach_per_squadra(t)
    assert r == {'Italy': ['Azeglio Vicini'], 'Argentina': ['Carlos Bilardo'], 'Brazil': ['Sebastião Lazaroni']}, r
    pag = """== Final ranking ==
{| class="wikitable"
|-
! Pos !! Team !! Pld
|-
| scope=row | 1 || align=left | {{fb|FRG}} || 7
|-
! scope=row | 2
| align=left | {{flagicon|ARG}} [[Argentina national football team|Argentina]]
| 7
|-
| 3 || {{fb|ITA}} || 7
|}"""
    c = classifica(pag)
    assert c == [{'pos': 1, 'squadra': 'West Germany'}, {'pos': 2, 'squadra': 'Argentina'}, {'pos': 3, 'squadra': 'Italy'}], c
    print('selftest ok')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--in', dest='ingresso', default='competizioni-wikipedia.json')
    ap.add_argument('--out', default='competizioni-squadre.json')
    ap.add_argument('--solo')
    ap.add_argument('--selftest', action='store_true')
    a = ap.parse_args()
    if a.selftest:
        return selftest()
    ed = json.load(open(a.ingresso, encoding='utf-8'))
    risultato, scarti = {}, []
    for n, (i, e) in enumerate(ed.items(), 1):
        if a.solo and e['torneo'] != a.solo:
            continue
        r = {'coach': {}, 'classifica': []}
        r['coach'] = coach_per_squadra(wikitesto(e['pagina'] + ' squads'))   # pagina delle rose: "<pagina> squads"
        if not r['coach']:
            scarti.append(f"{e['torneo']} | {i} | {e['nome']}: nessun ct trovato nelle rose")
        if e['torneo'] == 'FIFA World Cup':
            r['classifica'] = classifica(wikitesto(e['pagina']))
            if len(r['classifica']) < 8:
                scarti.append(f"{e['torneo']} | {i} | {e['nome']}: classifica finale non letta ({len(r['classifica'])} righe)")
        risultato[i] = r
        if n % 20 == 0:
            print(f'  {n}/{len(ed)}')
        time.sleep(0.15)
    json.dump(risultato, open(a.out, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    open('competizioni-squadre-revisione.txt', 'w', encoding='utf-8').write('\n'.join(scarti))
    print('\nTorneo: edizioni | con ct | squadre con ct')
    per = {}
    for i, r in risultato.items():
        c = per.setdefault(ed[i]['torneo'], [0, 0, 0])
        c[0] += 1
        c[1] += bool(r['coach'])
        c[2] += len(r['coach'])
    for t, c in per.items():
        print(f'  {t}: {c[0]} | {c[1]} | {c[2]}')
    print('Mondiali con classifica completa:', sum(1 for i, r in risultato.items() if len(r['classifica']) >= 8))
    print(f'Problemi: {len(scarti)} (vedi competizioni-squadre-revisione.txt)')


if __name__ == '__main__':
    main()
