#!/usr/bin/env python3
"""Quante partecipazioni a tornei di nazionali hanno gli indizi per un quiz? (Wikidata, CC0)

Uso (dal proprio computer, serve Internet; solo libreria standard di Python 3.9+):
    python conta_competizioni.py                       # tutti i tornei
    python conta_competizioni.py --solo "FIFA World Cup"
    python conta_competizioni.py --serie "FIFA World Cup=Q19317"   # forza l'identificativo se la ricerca sbaglia
    python conta_competizioni.py --selftest

Per ogni torneo trova la serie su Wikidata, poi le edizioni (anno, paese ospitante) e le partecipazioni delle nazionali
(posizione finale, commissario tecnico). Scopre anche quali altre proprieta' sono usate sulle edizioni e sulle partecipazioni
(per trovare il capocannoniere, ecc.). Scrive competizioni-conteggi.json (riassunto) e competizioni-grezzo.json (i dati, per la fase successiva).
"""
import argparse, collections, json, sys, time, urllib.parse, urllib.request

ENDPOINT = 'https://query.wikidata.org/sparql'
API = 'https://www.wikidata.org/w/api.php'
UA = 'CompetitionQuizDataBuilder/0.1 (info.fc.developer@gmail.com)'
NAZIONALE = 'Q6979593'   # nazionale di calcio (squadra nazionale di football)

# nome inglese del torneo -> parole attese nella descrizione del risultato di ricerca (per scegliere quello giusto)
TORNEI = {
    'FIFA World Cup': 'football',
    'UEFA European Championship': 'football',
    'Copa América': 'football',
    'Africa Cup of Nations': 'football',
    'AFC Asian Cup': 'football',
    'CONCACAF Gold Cup': 'football',
    'UEFA Nations League': 'football',
    'FIFA Confederations Cup': 'football',
    'OFC Nations Cup': 'football',
    'CONCACAF Nations League': 'football',
}


def http_json(url, tries=3):
    for n in range(tries):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': UA, 'Accept': 'application/json'})
            with urllib.request.urlopen(req, timeout=150) as r:
                return json.load(r)
        except Exception as e:
            print(f'    tentativo {n + 1} fallito ({str(e)[:80]}); riprovo tra {10 * (n + 1)}s', file=sys.stderr)
            time.sleep(10 * (n + 1))
    return None


def sparql(q):
    d = http_json(ENDPOINT + '?format=json&query=' + urllib.parse.quote(q, safe=''))
    return d['results']['bindings'] if d else None


def cerca_serie(nome, parola):
    """Cerca il torneo per nome; ritorna (id, descrizione) del primo risultato che parla di calcio."""
    url = API + '?' + urllib.parse.urlencode({'action': 'wbsearchentities', 'search': nome, 'language': 'en', 'type': 'item', 'limit': 8, 'format': 'json'})
    d = http_json(url)
    for r in (d or {}).get('search', []):
        if parola in (r.get('description') or '').lower():
            return r['id'], r.get('description', '')
    return None, ''


def etichette(ids):
    """id di proprieta' -> nome inglese (per capire cosa sono)."""
    out = {}
    ids = list(ids)
    for i in range(0, len(ids), 40):
        url = API + '?' + urllib.parse.urlencode({'action': 'wbgetentities', 'ids': '|'.join(ids[i:i + 40]), 'props': 'labels', 'languages': 'en', 'format': 'json'})
        d = http_json(url) or {}
        for k, v in d.get('entities', {}).items():
            out[k] = v.get('labels', {}).get('en', {}).get('value', '?')
    return out


def diagnosi(nome, serie=None):
    """Mostra cosa ha trovato la ricerca e quali proprieta' puntano alla serie: serve a capire come sono collegate le edizioni."""
    url = API + '?' + urllib.parse.urlencode({'action': 'wbsearchentities', 'search': nome, 'language': 'en', 'type': 'item', 'limit': 8, 'format': 'json'})
    print(f'\n-- Diagnosi "{nome}" --')
    for r in (http_json(url) or {}).get('search', []):
        print(f"   candidato {r['id']}: {r.get('label')} | {r.get('description')}")
    if not serie:
        return
    e = etichette([serie])
    print(f'   serie scelta {serie}: {e.get(serie, "?")}')
    rows = sparql('SELECT ?p (COUNT(?x) AS ?n) WHERE { ?x ?p wd:' + serie + ' . FILTER(STRSTARTS(STR(?p), "http://www.wikidata.org/prop/direct/")) } GROUP BY ?p ORDER BY DESC(?n) LIMIT 15') or []
    nomi = etichette([idv(r, 'p') for r in rows])
    print('   proprieta\' che puntano alla serie:', ', '.join(f"{idv(r, 'p')} {nomi.get(idv(r, 'p'), '?')} ({r['n']['value']})" for r in rows) or 'nessuna')
    ex = sparql('SELECT ?x ?xLabel WHERE { ?x ?p wd:' + serie + ' . FILTER(STRSTARTS(STR(?p), "http://www.wikidata.org/prop/direct/")) SERVICE wikibase:label { bd:serviceParam wikibase:language "en". } } LIMIT 8') or []
    print('   esempi di voci collegate:', '; '.join(f"{idv(r, 'x')} {r.get('xLabel', {}).get('value', '')}" for r in ex) or 'nessuna')


def q_edizioni(serie):
    return ('SELECT ?ed ?edLabel ?anno ?ospite ?ospiteLabel WHERE { '
            f'?ed wdt:P179|wdt:P31|wdt:P3450 wd:{serie} . '
            'OPTIONAL { ?ed wdt:P580|wdt:P585 ?d . BIND(YEAR(?d) AS ?anno) } OPTIONAL { ?ed wdt:P17 ?ospite } '
            'SERVICE wikibase:label { bd:serviceParam wikibase:language "en". } }')


def q_partecipazioni(serie):
    return ('SELECT ?ed ?team ?teamLabel ?rank ?coach ?coachLabel WHERE { '
            f'?ed wdt:P179|wdt:P31|wdt:P3450 wd:{serie} . '
            f'?team p:P1344 ?st . ?st ps:P1344 ?ed . ?team wdt:P31/wdt:P279* wd:{NAZIONALE} . '
            'OPTIONAL { ?st pq:P1352 ?rank } OPTIONAL { ?st pq:P286 ?coach } '
            'SERVICE wikibase:label { bd:serviceParam wikibase:language "en". } }')


def q_squadre_su_edizione(serie):
    """Alternativa: squadre elencate sull'edizione stessa (proprieta' 'squadra partecipante')."""
    return ('SELECT ?ed ?team ?teamLabel WHERE { '
            f'?ed wdt:P179|wdt:P31|wdt:P3450 wd:{serie} . ?ed wdt:P1923 ?team . '
            'SERVICE wikibase:label { bd:serviceParam wikibase:language "en". } }')


def q_proprieta_edizioni(serie):
    return ('SELECT ?p (COUNT(DISTINCT ?ed) AS ?n) WHERE { '
            f'?ed wdt:P179|wdt:P31|wdt:P3450 wd:{serie} . ?ed ?p ?o . FILTER(STRSTARTS(STR(?p), "http://www.wikidata.org/prop/direct/")) }} GROUP BY ?p ORDER BY DESC(?n) LIMIT 40')


def q_qualificatori(serie):
    return ('SELECT ?p (COUNT(*) AS ?n) WHERE { '
            f'?ed wdt:P179|wdt:P31|wdt:P3450 wd:{serie} . ?team p:P1344 ?st . ?st ps:P1344 ?ed . ?st ?p ?o . '
            'FILTER(STRSTARTS(STR(?p), "http://www.wikidata.org/prop/qualifier/")) } GROUP BY ?p ORDER BY DESC(?n) LIMIT 30')


def idv(r, k):
    return r[k]['value'].rsplit('/', 1)[-1] if k in r else None


def valido(nome):
    return bool(nome) and not (nome[0] == 'Q' and nome[1:].isdigit())


def riassumi(edizioni, partec):
    """edizioni: {id: {anno, ospiti[]}}, partec: {(ed, team): {rank, coach}} -> conteggi."""
    con_anno = sum(1 for e in edizioni.values() if e.get('anno'))
    con_ospite = sum(1 for e in edizioni.values() if e.get('ospiti'))
    ed_con_part = {k[0] for k in partec}
    return {
        'edizioni': len(edizioni), 'edizioni_con_anno': con_anno, 'edizioni_con_ospite': con_ospite,
        'edizioni_con_squadre': len(ed_con_part),
        'partecipazioni': len(partec),
        'con_posizione': sum(1 for p in partec.values() if p.get('rank')),
        'con_ct': sum(1 for p in partec.values() if p.get('coach')),
        'squadre_diverse': len({k[1] for k in partec}),
    }


def tratta(nome, serie, risultato):
    print(f'\n== {nome} ({serie}) ==')
    ed_rows = sparql(q_edizioni(serie))
    pa_rows = sparql(q_partecipazioni(serie))
    if ed_rows is None or pa_rows is None:
        print('   timeout: saltato (rilancia con --solo)')
        return
    edizioni = {}
    for r in ed_rows:
        i = idv(r, 'ed')
        e = edizioni.setdefault(i, {'nome': r.get('edLabel', {}).get('value', ''), 'anno': None, 'ospiti': []})
        if 'anno' in r:
            e['anno'] = int(r['anno']['value'])
        o = r.get('ospiteLabel', {}).get('value')
        if valido(o) and o not in e['ospiti']:
            e['ospiti'].append(o)
    partec = {}
    for r in pa_rows:
        t = r.get('teamLabel', {}).get('value')
        if not valido(t):
            continue
        k = (idv(r, 'ed'), idv(r, 'team'))
        p = partec.setdefault(k, {'squadra': t, 'rank': None, 'coach': None})
        if 'rank' in r:
            p['rank'] = r['rank']['value']
        c = r.get('coachLabel', {}).get('value')
        if valido(c):
            p['coach'] = c
    # se le partecipazioni mancano ma le squadre sono elencate sull'edizione, le contiamo comunque (senza posizione ne' ct)
    extra = 0
    if len(partec) < 3:
        for r in sparql(q_squadre_su_edizione(serie)) or []:
            t = r.get('teamLabel', {}).get('value')
            k = (idv(r, 'ed'), idv(r, 'team'))
            if valido(t) and k not in partec:
                partec[k] = {'squadra': t, 'rank': None, 'coach': None}
                extra += 1
    if not edizioni:
        print('   nessuna edizione trovata: serie sbagliata o edizioni collegate in altro modo')
        diagnosi(nome, serie)
    s = riassumi(edizioni, partec)
    s['squadre_da_proprieta_edizione'] = extra
    prop_ed = [(idv(r, 'p'), int(r['n']['value'])) for r in (sparql(q_proprieta_edizioni(serie)) or [])]
    qual = [(idv(r, 'p'), int(r['n']['value'])) for r in (sparql(q_qualificatori(serie)) or [])]
    nomi = etichette({p for p, _ in prop_ed} | {p for p, _ in qual})
    s['proprieta_edizioni'] = [{'id': p, 'nome': nomi.get(p, '?'), 'edizioni': n} for p, n in prop_ed]
    s['qualificatori_partecipazione'] = [{'id': p, 'nome': nomi.get(p, '?'), 'usi': n} for p, n in qual]
    for k in ('edizioni', 'edizioni_con_anno', 'edizioni_con_ospite', 'edizioni_con_squadre', 'partecipazioni', 'con_posizione', 'con_ct', 'squadre_diverse'):
        print(f'   {k:24s} {s[k]}')
    print('   proprieta\' sulle edizioni:', ', '.join(f"{x['nome']}({x['edizioni']})" for x in s['proprieta_edizioni'][:15]))
    print('   qualificatori sulle partecipazioni:', ', '.join(f"{x['nome']}({x['usi']})" for x in s['qualificatori_partecipazione'][:12]))
    risultato['conteggi'][nome] = {'serie': serie, **s}
    risultato['grezzo'][nome] = {'edizioni': edizioni, 'partecipazioni': [{'edizione': k[0], 'team_id': k[1], **v} for k, v in partec.items()]}


def selftest():
    ed = {'E1': {'anno': 1990, 'ospiti': ['Italy']}, 'E2': {'anno': None, 'ospiti': []}}
    pa = {('E1', 'T1'): {'rank': '1', 'coach': 'X'}, ('E1', 'T2'): {'rank': None, 'coach': None}, ('E2', 'T1'): {'rank': '2', 'coach': None}}
    s = riassumi(ed, pa)
    assert s['edizioni'] == 2 and s['edizioni_con_anno'] == 1 and s['edizioni_con_ospite'] == 1, s
    assert s['partecipazioni'] == 3 and s['con_posizione'] == 2 and s['con_ct'] == 1 and s['squadre_diverse'] == 2, s
    assert idv({'x': {'value': 'http://www.wikidata.org/entity/Q42'}}, 'x') == 'Q42' and idv({}, 'x') is None
    assert valido('Italy') and not valido('Q123') and not valido('')
    print('selftest ok')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--solo', help='un solo torneo (nome inglese come nell\'elenco)')
    ap.add_argument('--serie', action='append', default=[], help='"Nome=Qid" per forzare l\'identificativo (ripetibile)')
    ap.add_argument('--selftest', action='store_true')
    ap.add_argument('--diagnosi', help='nome inglese del torneo: mostra candidati e collegamenti, senza contare')
    a = ap.parse_args()
    if a.selftest:
        return selftest()
    forzate = dict(x.split('=', 1) for x in a.serie)
    if a.diagnosi:
        return diagnosi(a.diagnosi, forzate.get(a.diagnosi) or cerca_serie(a.diagnosi, TORNEI.get(a.diagnosi, 'football'))[0])
    risultato = {'conteggi': {}, 'grezzo': {}}
    for nome, parola in TORNEI.items():
        if a.solo and a.solo != nome:
            continue
        serie = forzate.get(nome)
        if not serie:
            serie, desc = cerca_serie(nome, parola)
            print(f'\nRicerca "{nome}": {serie} ({desc})' if serie else f'\nRicerca "{nome}": non trovato (usa --serie "{nome}=Q...")')
        if serie:
            tratta(nome, serie, risultato)
    with open('competizioni-conteggi.json', 'w', encoding='utf-8') as f:
        json.dump(risultato['conteggi'], f, ensure_ascii=False, indent=1)
    with open('competizioni-grezzo.json', 'w', encoding='utf-8') as f:
        json.dump(risultato['grezzo'], f, ensure_ascii=False)
    print('\nSalvato competizioni-conteggi.json e competizioni-grezzo.json')


if __name__ == '__main__':
    main()
