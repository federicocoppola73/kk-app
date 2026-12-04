#!/usr/bin/env python3
"""Secondo passo: commissario tecnico di ogni squadra (pagine delle rose) e classifica finale completa dei Mondiali.

Uso (dal proprio computer; serve competizioni-wikipedia.json accanto):
    python competizioni_squadre.py
    python competizioni_squadre.py --solo "FIFA World Cup"
    python competizioni_squadre.py --selftest

Per ogni edizione legge la pagina "<edizione> squads" (sezione per squadra con "Head coach: ...") e, per i Mondiali, la tabella
"Final ranking" della pagina dell'edizione. Scrive competizioni-squadre.json e competizioni-squadre-revisione.txt.
"""
import argparse, html, json, re, sys, time
import urllib.parse
from competizioni_wikipedia import voci, wikitesto, senza_rumore, pulisci_nome, chiama, API_WP

VERSIONE = 'classifica v11 (giocatori piu\' presenti per squadra)'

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
            out.setdefault(pulisci_nome(squadra[0]['nome']), [x['nome'] for x in ct])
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


def classifica(testo, richiedi_esito=False):
    """Classifica finale: la tabella con intestazione 'Team' + (Pld, Pts o 'Final result'), ovunque sia nella pagina.
    [{pos, squadra, esito}] (solo posizioni numeriche; esito = ultima cella se testuale, es. 'Eliminated in quarterfinals'). Vuota se non si capisce."""
    testo = testo or ''
    migliore, da = [], 0
    while True:
        i = testo.find('{|', da)
        if i < 0:
            break
        j = testo.find('\n|}', i)
        if j < 0:
            break
        da = j + 3
        blocco = senza_rumore(testo[i:j])
        righe = blocco.split('\n|-')
        intest = ' '.join(righe[:2])
        if not (re.search(r'\bTeam\b', intest) and re.search(r'Pld|Pts|Final result', intest)):
            continue
        if richiedi_esito and 'Final result' not in blocco:
            continue
        out = []
        col = next((k for r in righe[:2] for k, x in enumerate(celle(r)) if re.fullmatch(r'\s*Team\s*', re.sub(r'<[^>]*>', '', x.split('|')[-1]))), None)
        for riga in righe[1:]:
            c = celle(riga)
            pos = next((int(x) for x in c[:2] if re.fullmatch(r'\d{1,2}', x)), None)
            if pos is None:
                continue
            if col is not None and col < len(c):
                v = voci(c[col])
                squadra = v[0]['nome'] if v else None
            else:
                squadra = next((v[0]['nome'] for x in c if not re.fullmatch(r'[\d.,\s+\-−–]*|[A-Za-z]', x) for v in [voci(x)] if v), None)
            if not squadra:
                continue
            ultima = c[-1] if c else ''
            esito = ''
            if not re.fullmatch(r'[\d.,\s+\-−–]*', ultima):
                esito = re.sub(r"\[\[(?:[^\]|]*\|)?([^\]]*)\]\]", r'\1', ultima)
                esito = re.sub(r"'{2,}|<[^>]*>|\{\{[^}]*\}\}", '', esito)
                esito = re.sub(r'\s+', ' ', esito).strip()
            out.append({'pos': pos, 'squadra': squadra, 'esito': esito})
        visti = {x['squadra'] for x in migliore}
        migliore += [x for x in out if x['squadra'] not in visti]
    migliore.sort(key=lambda x: x['pos'])
    return migliore


def wikitesto_espanso(titolo):
    """Wikitesto con i template espansi dal server (le tabelle incluse da un template compaiono per esteso)."""
    d = chiama(API_WP + '?' + urllib.parse.urlencode({'action': 'expandtemplates', 'prop': 'wikitext', 'text': '{{:' + titolo + '}}', 'format': 'json', 'formatversion': 2}))
    try:
        return d['expandtemplates']['wikitext']
    except Exception:
        return None


def intestazioni(testo):
    """Per la diagnosi: per ogni tabella con 'Team' nelle prime righe, intestazione e prime righe in forma piatta."""
    out, da = [], 0
    while True:
        i = (testo or '').find('{|', da)
        if i < 0:
            return out
        da = i + 2
        pezzo = testo[i:i + 700]
        if 'Team' in pezzo[:400]:
            out.append(re.sub(r'\s+', ' ', pezzo)[:260])


def html_pagina(titolo):
    """Pagina gia' resa in HTML dal server (le tabelle generate da moduli compaiono per esteso)."""
    d = chiama(API_WP + '?' + urllib.parse.urlencode({'action': 'parse', 'page': titolo, 'prop': 'text', 'redirects': 1, 'format': 'json', 'formatversion': 2}))
    try:
        return d['parse']['text']
    except Exception:
        return None


def _testo_html(h):
    h = re.sub(r'<style.*?</style>|<sup[^>]*>.*?</sup>|<templatestyles[^>]*>', '', h or '', flags=re.S)
    h = re.sub(r'<[^>]+>', '', h)
    return re.sub(r'\s+', ' ', html.unescape(h).replace('\xa0', ' ')).strip()


def _celle_html(riga):
    return [_testo_html(c) for c in re.findall(r'<t[dh][^>]*>(.*?)</t[dh]>', riga, flags=re.S)]


def giocatori_html(pagina_html, quanti=2):
    """Pagina delle rose resa in HTML -> {squadra: [nomi]}: i `quanti` giocatori con piu' presenze (caps) di ogni squadra.

    Ogni squadra e' un'intestazione seguita da una tabella con colonne 'Player' e 'Caps'. Se mancano le presenze
    la squadra non ha giocatori (meglio nessun indizio che uno a caso)."""
    out = {}
    parti = re.split(r'<h([2-4])[^>]*>(.*?)</h\1>', pagina_html or '', flags=re.S)
    for k in range(1, len(parti) - 2, 3):
        titolo = re.sub(r'\[edit\]|\[modifica\]', '', _testo_html(parti[k + 1])).strip()
        tab = re.search(r'<table.*?</table>', parti[k + 2], flags=re.S)
        if not titolo or not tab:
            continue
        righe = re.findall(r'<tr.*?</tr>', tab.group(0), flags=re.S)
        intest = next((_celle_html(r) for r in righe if 'Player' in _celle_html(r)), None)
        if not intest or 'Caps' not in intest:
            continue
        ip, ic = intest.index('Player'), intest.index('Caps')
        gioc = []
        for r in righe:
            c = _celle_html(r)
            if len(c) != len(intest) or c == intest:
                continue
            nome = re.sub(r'\s*\((?:c|captain|vice-captain|vc)\)', '', c[ip], flags=re.I).strip()
            m = re.search(r'\d+', c[ic])
            if nome and m:
                gioc.append((int(m.group(0)), nome))
        if not gioc:
            continue
        gioc.sort(key=lambda x: -x[0])      # a parita' di presenze resta l'ordine della tabella
        squadra = voci('[[' + titolo + ']]')
        nome_sq = pulisci_nome(squadra[0]['nome']) if squadra else pulisci_nome(titolo)
        out.setdefault(nome_sq, [n for _, n in gioc[:quanti]])
    return out


def classifica_html(pagina_html):
    """Classifica finale dalla pagina in HTML: tabella con 'Team' e 'Final result'. [{pos, squadra, esito}]; l'esito vale anche per le righe coperte da rowspan."""
    migliore = []
    for tab in re.findall(r'<table.*?</table>', pagina_html or '', flags=re.S):
        if 'Final result' not in tab:
            continue
        righe = re.findall(r'<tr[^>]*>(.*?)</tr>', tab, flags=re.S)
        intest = None
        for r in righe:
            nomi = [_testo_html(c) for c in re.findall(r'<th[^>]*>(.*?)</th>', r, flags=re.S)]
            if any(n.startswith('Team') for n in nomi) and any('Final result' in n for n in nomi):
                intest = nomi
                break
        if not intest:
            continue
        col = next(k for k, n in enumerate(intest) if n.startswith('Team'))
        ncol = len(intest)
        out, resto, esito_corrente = [], 0, ''
        for r in righe:
            celle_h = re.findall(r'<t([dh])([^>]*)>(.*?)</t[dh]>', r, flags=re.S)
            if len(celle_h) <= col:
                continue
            testi = [_testo_html(c[2]) for c in celle_h]
            if len(celle_h) >= ncol:
                m = re.search(r'rowspan="?(\d+)', celle_h[-1][1])
                esito_corrente, resto = testi[-1], (int(m.group(1)) - 1 if m else 0)
            elif resto > 0:
                resto -= 1
            else:
                esito_corrente = ''
            mp = re.match(r'\d{1,2}', testi[0])
            if not mp:
                continue
            squadra = pulisci_nome(re.sub(r'\s*\((?:H|C|T|W|Q)\)\s*$|\s*\[[^\]]*\]', '', testi[col]))
            if squadra:
                out.append({'pos': int(mp.group(0)), 'squadra': squadra, 'esito': esito_corrente})
        if len(out) > len(migliore):
            migliore = out
    return migliore


def pulito(t):
    t = re.sub(r'<templatestyles[^>]*>(?:</templatestyles>)?', '', t)
    t = re.sub(r'<div class="navbar.*?</div>', '', t, flags=re.S)
    return re.sub(r' style="[^"]*"', '', t)


def intorno(testo, parola, prima=700, dopo=2600):
    """Per la diagnosi: testo ripulito intorno alla prima occorrenza di `parola`."""
    testo = testo or ''
    k = testo.find(parola)
    if k < 0:
        return f'(\'{parola}\' non presente nel testo espanso, {len(testo)} caratteri)'
    return pulito(testo[max(0, k - prima):k + dopo])


def riassunto_tabelle(testo):
    """Per la diagnosi: (posizione, righe, ha 'Final result') di ogni tabella."""
    out, da = [], 0
    while True:
        i = (testo or '').find('{|', da)
        if i < 0:
            return out
        j = testo.find('\n|}', i)
        blocco = testo[i:j if j > 0 else len(testo)]
        out.append((i, blocco.count('\n|-'), 'Final result' in blocco))
        da = i + 2


def tabelle_team(testo):
    """Per la diagnosi: testo grezzo delle tabelle che hanno 'Team' nell'intestazione."""
    out, da = [], 0
    while True:
        i = (testo or '').find('{|', da)
        if i < 0:
            return out
        da = i + 2
        if 'Team' in testo[i:i + 400]:
            j = testo.find('\n|}', i)
            out.append(testo[i:j if j > 0 else i + 2500])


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
    assert [(x['pos'], x['squadra']) for x in c] == [(1, 'West Germany'), (2, 'Argentina'), (3, 'Italy')], c
    pag2 = "==Statistics==\n{| class=\"wikitable\"\n|-\n! Pos !! Grp !! Team !! Pld !! Pts !! Final result\n|-\n| 1 || D || {{fb|FRG}} || 7 || 12 || Champions\n|-\n| 5 || D || [[Yugoslavia national football team|Yugoslavia]] || 5 || 7 || Eliminated in [[quarterfinals]]\n|-\n| 6 || A || {{fb|TCH}} || 5 || 6 ||\n|}"
    pag3 = pag2.replace('! Pos !! Grp !! Team !!', '! <abbr title=\"Position\">Pos</abbr> !! <abbr title=\"Group\">Grp</abbr> !! scope=\"col\" width=180|Team<templatestyles src=\"x.css\"></templatestyles> !!')
    c3 = classifica(pag3)
    assert [(x['pos'], x['squadra']) for x in c3] == [(1, 'West Germany'), (5, 'Yugoslavia'), (6, 'Czechoslovakia')], c3
    c2 = classifica(pag2)
    assert [(x['pos'], x['squadra']) for x in c2] == [(1, 'West Germany'), (5, 'Yugoslavia'), (6, 'Czechoslovakia')] and c2[1]['esito'] == 'Eliminated in quarterfinals', c2
    ph = '<table class="wikitable"><tr><th>Pos</th><th>Grp</th><th>Team<div>v t e</div></th><th>Pld</th><th>Final result</th></tr>' \
         '<tr><td>1</td><td>D</td><th>&#160;<a href="/x">West Germany</a></th><td>7</td><td rowspan="2">Champions</td></tr>' \
         '<tr><td>2</td><td>B</td><th><a>Argentina</a></th><td>7</td><td>Runners-up</td></tr>' \
         '<tr><td>5</td><td>D</td><th><a>Yugoslavia</a></th><td>5</td><td rowspan="2">Eliminated in quarterfinals</td></tr>' \
         '<tr><td>6</td><td>A</td><th><a>Czechoslovakia</a></th><td>5</td></tr></table>'
    ch = classifica_html(ph)
    assert [(x['pos'], x['squadra'], x['esito']) for x in ch] == [(1, 'West Germany', 'Champions'), (2, 'Argentina', 'Runners-up'), (5, 'Yugoslavia', 'Eliminated in quarterfinals'), (6, 'Czechoslovakia', 'Eliminated in quarterfinals')], ch
    h = '''<h2>Group A</h2><h3 id="Italy">Italy[edit]</h3><table class="wikitable"><tr><th>No.</th><th>Pos.</th><th>Player</th><th>Date of birth (age)</th><th>Caps</th><th>Club</th></tr>
<tr><td>1</td><td>GK</td><th scope="row">Walter Zenga</th><td>28 April 1960</td><td>35</td><td>Inter</td></tr>
<tr><td>3</td><td>DF</td><th scope="row">Giuseppe Bergomi (captain)</th><td>22 December 1963</td><td>65</td><td>Inter</td></tr>
<tr><td>2</td><td>DF</td><th scope="row">Franco Baresi</th><td>8 May 1960</td><td>39</td><td>Milan</td></tr></table>
<h3>References</h3><p>x</p><h3>Uruguay</h3><table><tr><th>Player</th><th>Caps</th></tr><tr><td>A B</td><td>0-</td></tr></table>'''
    g = giocatori_html(h)
    assert g['Italy'] == ['Giuseppe Bergomi', 'Franco Baresi'], g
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
    print('Versione:', VERSIONE)
    ed = json.load(open(a.ingresso, encoding='utf-8'))
    risultato, scarti, dump = {}, [], []
    for n, (i, e) in enumerate(ed.items(), 1):
        if a.solo and e['torneo'] != a.solo:
            continue
        r = {'coach': {}, 'classifica': []}
        r['coach'] = coach_per_squadra(wikitesto(e['pagina'] + ' squads'))   # pagina delle rose: "<pagina> squads"
        if not r['coach']:
            scarti.append(f"{e['torneo']} | {i} | {e['nome']}: nessun ct trovato nelle rose")
        if e['torneo'] == 'FIFA World Cup':
            r['classifica'] = classifica_html(html_pagina(e['pagina']))
            if len(r['classifica']) < 8:
                r['classifica'] = classifica(wikitesto(e['pagina']), richiedi_esito=True)
            if len(r['classifica']) < 8:
                espanso = wikitesto_espanso(e['pagina'])
                r['classifica'] = classifica(espanso, richiedi_esito=True)
                if len(r['classifica']) < 8:
                    dump.append('=== ' + e['nome'] + ' ===\n' + intorno(espanso, 'Final result') + '\n--- tabelle: ' + str(riassunto_tabelle(espanso)))
                    scarti.append(f"{e['torneo']} | {i} | {e['nome']}: classifica finale non letta ({len(r['classifica'])} righe); tabelle con Team: {intestazioni(espanso)[:3]}")
        if e['torneo'] == 'FIFA World Cup':
            sq = e.get('squadre')
            nsq = sq if isinstance(sq, int) else len(sq or [])
            ncl = len({x['squadra'] for x in r['classifica']})
            ccampioni = [x['squadra'] for x in r['classifica'] if x['pos'] == 1]
            in_cl = {x['squadra'] for x in r['classifica']}
            solo_rose = sorted(set(r['coach']) - in_cl)
            solo_cl = sorted(in_cl - set(r['coach']))
            if solo_rose or solo_cl:
                scarti.append(f"{e['torneo']} | {i} | {e['nome']}: classifica {ncl} squadre, partecipanti {nsq}; nelle rose ma non in classifica: {solo_rose}; in classifica ma non nelle rose: {solo_cl}")
            if len(r['classifica']) and (len(ccampioni) != 1 or len(ccampioni[0]) <= 1):
                scarti.append(f"{e['torneo']} | {i} | {e['nome']}: vincitrice dubbia {ccampioni}")
        r['partecipanti'] = sorted(set(r['coach']) | {x['squadra'] for x in r['classifica']})
        gioc = giocatori_html(html_pagina(e['pagina'] + ' squads'))
        r['giocatori'] = {t: v for t, v in gioc.items() if not r['partecipanti'] or t in r['partecipanti']}
        risultato[i] = r
        if n % 20 == 0:
            print(f'  {n}/{len(ed)}')
        time.sleep(0.15)
    json.dump(risultato, open(a.out, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    open('competizioni-squadre-revisione.txt', 'w', encoding='utf-8').write('\n'.join(scarti))
    if dump:
        open('competizioni-squadre-debug.txt', 'w', encoding='utf-8').write('\n\n'.join(dump))
    print('\nTorneo: edizioni | con ct | squadre con ct | squadre con giocatori')
    per = {}
    for i, r in risultato.items():
        c = per.setdefault(ed[i]['torneo'], [0, 0, 0, 0])
        c[0] += 1
        c[1] += bool(r['coach'])
        c[2] += len(r['coach'])
        c[3] += len(r.get('giocatori', {}))
    for t, c in per.items():
        print(f'  {t}: {c[0]} | {c[1]} | {c[2]} | {c[3]}')
    print('Mondiali con classifica completa:', sum(1 for i, r in risultato.items() if len(r['classifica']) >= 8))
    print(f'Problemi: {len(scarti)} (vedi competizioni-squadre-revisione.txt)')


if __name__ == '__main__':
    main()
