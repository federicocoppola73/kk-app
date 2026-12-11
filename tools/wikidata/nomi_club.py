#!/usr/bin/env python3
"""Aggiunge il nome breve ai club di pacchetto.json.

Uso:
    python nomi_club.py pacchetto.json --out pacchetto-breve.json

Per ogni club (identificativo Wikidata) prende, in ordine:
  1. il nome breve di Wikidata (proprieta P1813), preferendo inglese e alfabeto latino;
  2. altrimenti l'etichetta inglese ripulita da prefissi e forme giuridiche
     ("Club Social y Deportivo Colo-Colo" -> "Colo-Colo", "Associacao Portuguesa de Desportos" -> "Portuguesa");
  3. altrimenti il nome gia presente.
Ogni periodo nel pacchetto riceve il campo `short`; `name` resta quello originale.
Salva anche nomi-club.json (id -> nome breve) da rivedere a mano: correggi qualunque voce e rilancia con --nomi nomi-club.json.
"""
import argparse
import collections
import json
import re
import sys

from extract import sparql, val, qid
from pulisci import non_club

LATINO = re.compile(r"^[A-Za-z0-9\s\.\-'’&À-ɏ]+$")
# Prefissi/forme giuridiche da togliere all'inizio o alla fine del nome
PREFISSI = re.compile(
    r"^((?:[A-Za-z]\.){2,5}\s*|club\s+(social\s+y\s+deportivo|deportivo|atl[eé]tico|de\s+f[uú]tbol|de\s+regatas|sportivo|social\s+y\s+cultural|"
    r"atletico|esportivo|de\s+futebol|desportivo)\s+|"
    r"associa[cç][aã]o\s+(atl[eé]tica\s+|desportiva\s+|esportiva\s+)?|"
    r"associazione\s+(calcio|sportiva)\s+|societ[aà]\s+sportiva\s+|unione\s+sportiva\s+|"
    r"sociedade\s+esportiva\s+|sport\s+club\s+|clube\s+(de\s+regatas\s+do\s+|atl[eé]tico\s+|desportivo\s+de\s+)?|"
    r"football\s+club\s+|fu(ss|ß)ball(-?club)?\s+|verein\s+f[uü]r\s+leibes[uü]bungen\s+|"
    r"real\s+club\s+deportivo\s+|club\s+de\s+f[uú]tbol\s+|sociedad\s+deportiva\s+|uni[oó]n\s+deportiva\s+|"
    r"(a\.?f\.?c\.?|f\.?c\.?|s\.?c\.?|a\.?c\.?|c\.?f\.?|s\.?s\.?|a\.?s\.?|u\.?s\.?|s\.?v\.?|b\.?s\.?c\.?)\s+)", re.I)
SUFFISSI = re.compile(
    r"(\s+((?:[A-Za-z]\.){1,4}[A-Za-z]?\.?)|\s+de\s+football|\s+(football\s+club|futebol\s+clube|f[uú]tbol\s+club|calcio|f\.?c\.?|c\.?f\.?|s\.?c\.?|a\.?c\.?|a\.?s\.?d\.?|s\.?p\.?a\.?|"
    r"s\.?r\.?l\.?|e\.?v\.?|e\.?\s?v\.?|gmbh|1\d{3}|18\d{2}|19\d{2}|de\s+desportos|de\s+futebol|e\s+regatas|athletic\s+club|club\s+de\s+f[uú]tbol|balompi[eé]|fotboll))+$", re.I)


# Da queste parole in poi il nome e' solo forma giuridica/descrizione ("Enna Calcio Societa Cooperativa..." -> "Enna").
MARCATORI = re.compile(
    r"\s+(esporte\s+clube|futebol\s+clube|football\s+club|calcio|societ[aà]|sociedade|associazione|association|associa[cç][aã]o|"
    r"recreativo|dilettantistica|cooperativa|centro\s+(de|educativo)|sports\s+association|sportive|sportif|deportiva|"
    r"de\s+la\s+universidad|of\s+sport|sport\s+association)\b.*$", re.I)


# Nomi che la regola lascia troppo lunghi: nome ottenuto -> nome breve da usare (si applica ai file già abbreviati o no)
CORREZIONI = {
    'Bagnères-de-Luchon Sports Cierp-Gaud-Marignac': 'Luchon-Cierp', 'Merchants United Social, Sports and Cultural': 'Merchants United',
    'Ethnikos Omilos Filathlon Pireos Falirou': 'Ethnikos Pireo', 'Escuela Municipal Deportivo Binacional': 'Binacional',
    'Football Bourg-en-Bresse Péronnas 01': 'Bourg-Péronnas', 'Club de Gimnasia y Esgrima La Plata': 'Gimnasia La Plata',
    'Asociación Civil Mineros de Guayana': 'Mineros de Guayana', 'Instituto Atlético Central Córdoba': 'Instituto',
    'Fuenlabrada Promesas Madrid 2021': 'Fuenlabrada Promesas', 'Deportivo Independiente Medellín': 'Independiente Medellín',
    'San Francisco Golden Gate Gales': 'SF Golden Gate Gales', 'Racing Club de France Football': 'Racing Paris',
    'Montpellier Hérault Sport Club': 'Montpellier', 'Grêmio Esportivo Novorizontino': 'Novorizontino',
    'Club Universitario de Deportes': 'Universitario',
    'Cafetaleros de Chiapas Premier': 'Cafetaleros de Chiapas', 'Íþróttabandalag Vestmannaeyja': 'ÍBV', 'de Futebol Estrela da Amadora': 'Estrela Amadora',
    'UD San Sebastián de los Reyes': 'San Sebastián Reyes', 'Schiedamse Voetbal Vereniging': 'SVV Schiedam', 'Racing White Daring Molenbeek': 'RWD Molenbeek',
    'PFC Chernomorets Burgas Sofia': 'Chernomorets Burgas', 'Internațional Curtea de Argeș': 'Curtea de Argeș', 'Crucero del Norte Mutual Club': 'Crucero del Norte',
    'Chongqing Liangjiang Athletic': 'Chongqing Liangjiang', 'Sportul Studențesc București': 'Sportul Studențesc', 'Inverness Caledonian Thistle': 'Inverness CT',
    'CD Universidad César Vallejo': 'César Vallejo', 'Almirante Brown de Arrecifes': 'Almirante Brown', 'Willamette Valley Firebirds': 'Willamette Valley',
    'Viitorul-Pandurii Târgu Jiu': 'Pandurii Târgu Jiu',
    'Tiburones Rojos de Veracruz': 'Veracruz',
    'Royale Union Saint-Gilloise': 'Union Saint-Gilloise',
    'Lokomotiv Gorna Oryahovitsa': 'Lokomotiv Gorna',
    'Karmiotissa Pano Polemidion': 'Karmiotissa',
    'Gimnasia y Esgrima de Jujuy': 'Gimnasia Jujuy',
    'Esporte Clube Novo Hamburgo': 'Novo Hamburgo',
    'e Recreativa Caxias do Sul': 'Caxias do Sul',
    'Young Violets Austria Wien': 'Young Violets',
    'Sakhalin Yuzhno-Sakhalinsk': 'Sakhalin',
    'Royale Union Tubize-Braine': 'Tubize',
    'Racing FC Union Luxembourg': 'Racing Luxembourg',
    'Puteolana 1902 Internapoli': 'Puteolana',
    'Podbeskidzie Bielsko-Biała': 'Podbeskidzie',
    'Kimberley de Mar del Plata': 'Kimberley',
    'RCD Espanyol de Barcelona': 'Espanyol',
    'Club Universidad de Chile': 'Universidad de Chile',
    'Club Athletico Paranaense': 'Athletico Paranaense',
    'Hokkaido Consadole Sapporo': 'Consadole Sapporo',
    'Al Ittihad Alexandria Club': 'Al Ittihad Alexandria',
    'ACS ARO Muscelul Câmpulung': 'Muscelul Câmpulung',
    'Sepsi OSK Sfântu Gheorghe': 'Sepsi',
    'CSM Ceahlăul Piatra Neamț': 'Ceahlăul',
    'Club Deportes Antofagasta': 'Deportes Antofagasta',
    "Centre d'Esports Sabadell": 'Sabadell',
    'Esporte Clube Santo André': 'Santo André',
    'Gimnástica de Torrelavega': 'Gimnástica Torrelavega',
}

def abbrevia(nome):
    """Regola di ripiego: toglie prefissi e forme giuridiche, ma non lascia mai un nome vuoto o di una lettera."""
    n = re.sub(r"\s*\([^)]*\)", "", (nome or '')).strip()
    prima = n
    for _ in range(3):
        n2 = PREFISSI.sub('', n).strip()
        n2 = SUFFISSI.sub('', n2).strip(' ,.-')
        taglio = MARCATORI.sub('', n2).strip(' ,.-')
        if len(taglio) >= 3:
            n2 = taglio
        if n2 == n:
            break
        n = n2
    return n if len(n) >= 3 else prima


def e_sigla(t):
    """Sigle e abbreviazioni ("FCB", "HSV", "C.N.deF.") non vanno bene come nome da quiz."""
    return bool(re.fullmatch(r"[A-Z0-9.\s]{2,6}", t)) or bool(re.search(r"[A-Za-z]\.[A-Za-z]", t))


def scegli_breve(candidati):
    """candidati: lista di (lingua, testo) da P1813. Preferisce l'inglese, poi il piu corto in alfabeto latino."""
    latini = [(l, t) for l, t in candidati if LATINO.match(t) and not t.startswith('http') and not e_sigla(t)]
    if not latini:
        return None
    for l, t in latini:
        if l == 'en':
            return t
    return min(latini, key=lambda x: len(x[1]))[1]


def query_nomi(ids):
    valori = ' '.join('wd:' + i for i in ids)
    return (
        'SELECT ?c ?short (lang(?short) AS ?sl) ?label WHERE { VALUES ?c { %s } '
        'OPTIONAL { ?c wdt:P1813 ?short } '
        'OPTIONAL { ?c rdfs:label ?label . FILTER(lang(?label) = "en") } }' % valori)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('input')
    ap.add_argument('--out', default='pacchetto-breve.json')
    ap.add_argument('--nomi', help='file nomi-club.json gia rivisto a mano: le sue voci hanno la precedenza')
    ap.add_argument('--batch', type=int, default=150)
    args = ap.parse_args()

    with open(args.input, encoding='utf-8') as f:
        persone = json.load(f)

    # toglie i periodi che non sono club (squadra sconosciuta, voci di stagione) e chi resta senza club
    prima = len(persone)
    for p in persone:
        p['clubs'] = [c for c in p['clubs'] if not non_club(c)]
    persone = [p for p in persone if p['clubs']]
    print(f'tolti {prima - len(persone)} giocatori rimasti senza club')

    originali = {}
    for p in persone:
        for c in p['clubs']:
            if c.get('id'):
                originali.setdefault(c['id'], c['name'])
    ids = sorted(originali)
    print(f'{len(ids)} club distinti')

    brevi_wd, etichette = collections.defaultdict(list), {}
    for i in range(0, len(ids), args.batch):
        chunk = ids[i:i + args.batch]
        for row in sparql(query_nomi(chunk)):
            cid = qid(val(row, 'c'))
            if val(row, 'short'):
                brevi_wd[cid].append((val(row, 'sl') or '', val(row, 'short')))
            if val(row, 'label'):
                etichette[cid] = val(row, 'label')
        print(f'  {min(i + args.batch, len(ids))}/{len(ids)}')

    manuali = {}
    if args.nomi:
        with open(args.nomi, encoding='utf-8') as f:
            manuali = json.load(f)

    nomi, fonte = {}, collections.Counter()
    for cid in ids:
        if cid in manuali:
            nomi[cid], f = manuali[cid], 'manuale'
        else:
            wd = scegli_breve(brevi_wd.get(cid, []))
            if wd:
                nomi[cid], f = wd, 'wikidata'
            else:
                nomi[cid], f = abbrevia(etichette.get(cid) or originali[cid]), 'regola'
        fonte[f] += 1
    nomi = {k: CORREZIONI.get(v, v) for k, v in nomi.items()}

    for p in persone:
        for c in p['clubs']:
            c['short'] = nomi.get(c.get('id'), abbrevia(c['name']))
            c['short'] = CORREZIONI.get(c['short'], c['short'])

    with open(args.out, 'w', encoding='utf-8') as f:
        json.dump(persone, f, ensure_ascii=False, separators=(',', ':'))
    with open('nomi-club.json', 'w', encoding='utf-8') as f:
        json.dump(nomi, f, ensure_ascii=False, indent=0, sort_keys=True)

    lunghi = sorted(((len(v), v) for v in nomi.values()), reverse=True)[:15]
    print(f'Salvato {args.out}; nomi per fonte: {dict(fonte)}')
    print('Nomi brevi ancora piu lunghi:', [v for _, v in lunghi])


def selftest():
    prove = {
        'Associação Portuguesa de Desportos': 'Portuguesa',
        'Club Social y Deportivo Colo-Colo': 'Colo-Colo',
        'Football Club Barcelona': 'Barcelona',
        'Real Madrid': 'Real Madrid',
        'AC Milan': 'Milan',
        'Juventus Football Club': 'Juventus',
        'Enna Calcio Società Cooperativa Sportiva Dilettantistica': 'Enna',
        "G.S. Iraklis Thessalonikis (men's association football)": 'Iraklis Thessalonikis',
        'Veranópolis Esporte Clube Recreativo e Cultural': 'Veranópolis',
        'Hellas Verona Football Club': 'Hellas Verona',
        'Sporting Clube de Portugal': 'Sporting Clube de Portugal',
        'Borussia Dortmund': 'Borussia Dortmund',
        'Manchester United F.C.': 'Manchester United',
        'Paris Saint-Germain Football Club': 'Paris Saint-Germain',
        'Sport Club Corinthians Paulista': 'Corinthians Paulista',
        'Real Sociedad de Fútbol': 'Real Sociedad de Fútbol',
    }
    for ingresso, atteso in prove.items():
        ottenuto = abbrevia(ingresso)
        print(f'{"OK " if ottenuto == atteso else "KO "} {ingresso!r} -> {ottenuto!r} (atteso {atteso!r})')
    assert scegli_breve([('ja', 'レアル'), ('es', 'Colo-Colo'), ('en', 'Colo Colo')]) == 'Colo Colo'
    assert scegli_breve([('ja', 'レアル')]) is None
    assert scegli_breve([('', 'http://www.wikidata.org/.well-known/genid/abc')]) is None


if __name__ == '__main__':
    if '--selftest' in sys.argv:
        selftest()
    else:
        sys.exit(main())
