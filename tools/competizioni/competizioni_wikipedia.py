#!/usr/bin/env python3
"""Legge l'infobox delle pagine Wikipedia delle edizioni dei tornei di nazionali: ospite, prime quattro, capocannoniere, miglior giocatore.

Uso (dal proprio computer, serve Internet; solo libreria standard di Python 3.9+; lasciare accanto competizioni-grezzo.json):
    python competizioni_wikipedia.py
    python competizioni_wikipedia.py --solo "FIFA World Cup"
    python competizioni_wikipedia.py --selftest

Parte da competizioni-grezzo.json (le edizioni trovate su Wikidata da conta_competizioni.py), tiene solo le edizioni vere
(niente qualificazioni, liste di rose, edizioni future), trova la pagina inglese tramite Wikidata e ne legge l'infobox.
Scrive competizioni-wikipedia.json e competizioni-wikipedia-revisione.txt (edizioni senza vincitrice o senza pagina).
Sono fatti (chi ha vinto, dove, quando); il testo delle pagine (CC BY-SA) serve solo per leggerli.
"""
import argparse, json, re, sys, time, urllib.parse, urllib.request

UA = 'KitAndKick-data/1.0 (info.fc.developer@gmail.com)'
API_WD = 'https://www.wikidata.org/w/api.php'
API_WP = 'https://en.wikipedia.org/w/api.php'
ANNO_MAX = 2026

CAMPI_POSIZIONE = {
    1: ['champions', 'champion', 'winner', 'winners', 'first', 'championsother'],
    2: ['runnersup', 'runnerup', 'second', 'runnerupother', 'runnersupother'],
    3: ['third', 'thirdplace', 'thirdplaceother'],   # senza finale per il terzo posto qui ci sono le due semifinaliste
    4: ['fourth', 'fourthplace', 'fourthplaceother'],
}
CAMPI_OSPITE = ['hostcountries', 'hostcountry', 'hosts', 'host', 'hostnations', 'hostnation', 'countries', 'country']
CAMPI_CAPOCANNONIERE = ['topscorer', 'topscorers', 'topgoalscorer', 'topgoalscorers', 'goldenboot']
CAMPI_MIGLIORE = ['bestplayer', 'player', 'mvp', 'goldenball', 'playeroftournament']
CAMPI_SQUADRE = ['teams', 'numberofteams', 'numteams']
CAMPI_SEMIFINALISTE = ['semifinalists', 'semifinalist', 'semifinal', 'semis', 'semifinals']

NON_PRINCIPALE = re.compile(r'qualif|squad|list of|group|round|play-?off|\b[ABCD]$|finals?$|african nations championship', re.I)

SIGLE = {
    'ALG': 'Algeria', 'ANT': 'Netherlands Antilles', 'ARG': 'Argentina', 'AUS': 'Australia', 'BEL': 'Belgium', 'BFA': 'Burkina Faso',
    'BHR': 'Bahrain', 'BOL': 'Bolivia', 'BRA': 'Brazil', 'CAN': 'Canada', 'CHI': 'Chile', 'CHN': 'China', 'CIV': 'Ivory Coast',
    'CMR': 'Cameroon', 'COD': 'DR Congo', 'COL': 'Colombia', 'CRC': 'Costa Rica', 'CRO': 'Croatia', 'CUB': 'Cuba', 'CZE': 'Czechia',
    'DEN': 'Denmark', 'EGY': 'Egypt', 'ENG': 'England', 'ESP': 'Spain', 'FIJ': 'Fiji', 'FRA': 'France', 'FRG': 'West Germany',
    'GER': 'Germany', 'GHA': 'Ghana', 'GRE': 'Greece', 'GUA': 'Guatemala', 'HKG': 'Hong Kong', 'HON': 'Honduras', 'HUN': 'Hungary',
    'IND': 'India', 'IRN': 'Iran', 'IRQ': 'Iraq', 'ISR': 'Israel', 'ITA': 'Italy', 'JAM': 'Jamaica', 'JOR': 'Jordan', 'JPN': 'Japan',
    'KOR': 'South Korea', 'KSA': 'Saudi Arabia', 'KUW': 'Kuwait', 'MAR': 'Morocco', 'MEX': 'Mexico', 'NCL': 'New Caledonia',
    'NED': 'Netherlands', 'NGA': 'Nigeria', 'NZL': 'New Zealand', 'PAN': 'Panama', 'PAR': 'Paraguay', 'PER': 'Peru',
    'PNG': 'Papua New Guinea', 'POR': 'Portugal', 'PRC': 'China', 'PRK': 'North Korea', 'QAT': 'Qatar', 'RSA': 'South Africa',
    'SEN': 'Senegal', 'SLV': 'El Salvador', 'SOL': 'Solomon Islands', 'SUI': 'Switzerland', 'TAH': 'Tahiti', 'TCH': 'Czechoslovakia',
    'TRI': 'Trinidad and Tobago', 'TUN': 'Tunisia', 'TUR': 'Turkey', 'UAE': 'United Arab Emirates', 'URS': 'Soviet Union',
    'THA': 'Thailand', 'SIN': 'Singapore', 'IDN': 'Indonesia', 'MAS': 'Malaysia', 'LBN': 'Lebanon', 'SYR': 'Syria', 'OMA': 'Oman', 'TKM': 'Turkmenistan', 'TPE': 'Chinese Taipei',
    'URU': 'Uruguay', 'US': 'United States', 'USA': 'United States', 'UZB': 'Uzbekistan', 'VAN': 'Vanuatu', 'YUG': 'Yugoslavia',
}
# stessa squadra scritta in modi diversi
UNIFICA = {"Côte d'Ivoire": 'Ivory Coast', "People's Republic of China": 'China', 'Kingdom of Yugoslavia': 'Yugoslavia',
           'Czech Republic': 'Czechia', 'Republic of Ireland': 'Republic of Ireland',
           'China PR': 'China', 'IR Iran': 'Iran', 'Korea Republic': 'South Korea', 'Korea DPR': 'North Korea', 'USA': 'United States'}


def chiama(url, tentativi=5):
    for n in range(tentativi):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': UA})
            with urllib.request.urlopen(req, timeout=60) as r:
                return json.load(r)
        except Exception as e:
            print(f'    errore ({str(e)[:70]}); riprovo tra {4 * (n + 1)}s', file=sys.stderr)
            time.sleep(4 * (n + 1))
    return None


def anno_dal_nome(nome, anno):
    m = re.search(r'\b(1[89]\d\d|20\d\d)\b', nome or '')
    return int(m.group(1)) if m else anno


def edizione_principale(nome, anno_wd, torneo):
    if not nome or NON_PRINCIPALE.search(nome):
        # la fase finale della Nations League si chiama "Finals": l'edizione intera e' quella "2018-19 UEFA Nations League"
        return False
    a = anno_dal_nome(nome, anno_wd)
    return a is not None and a <= ANNO_MAX


def titoli_inglesi(ids):
    out = {}
    ids = list(ids)
    for i in range(0, len(ids), 50):
        d = chiama(API_WD + '?' + urllib.parse.urlencode({'action': 'wbgetentities', 'ids': '|'.join(ids[i:i + 50]), 'props': 'sitelinks', 'sitefilter': 'enwiki', 'format': 'json'}))
        for k, v in ((d or {}).get('entities') or {}).items():
            t = (v.get('sitelinks') or {}).get('enwiki', {}).get('title')
            if t:
                out[k] = t
    return out


def wikitesto(titolo):
    d = chiama(API_WP + '?' + urllib.parse.urlencode({'action': 'query', 'prop': 'revisions', 'rvprop': 'content', 'rvslots': 'main', 'redirects': 1, 'titles': titolo, 'format': 'json', 'formatversion': 2}))
    try:
        return d['query']['pages'][0]['revisions'][0]['slots']['main']['content']
    except Exception:
        return None


def estrai_infobox(testo):
    """Testo del primo modello 'Infobox ...' (graffe bilanciate), senza le graffe esterne."""
    m = re.search(r'\{\{\s*[Ii]nfobox', testo or '')
    if not m:
        return None
    i, depth, n = m.start(), 0, len(testo)
    j = i
    while j < n - 1:
        due = testo[j:j + 2]
        if due == '{{':
            depth += 1
            j += 2
        elif due == '}}':
            depth -= 1
            j += 2
            if depth == 0:
                return testo[i + 2:j - 2]
        else:
            j += 1
    return None


def parametri(corpo):
    """Parametri di primo livello di un modello: {nome_normalizzato: valore}."""
    parti, depth, cur, j = [], 0, [], 0
    while j < len(corpo):
        c2 = corpo[j:j + 2]
        if c2 in ('{{', '[['):
            depth += 1
            cur.append(c2)
            j += 2
        elif c2 in ('}}', ']]'):
            depth -= 1
            cur.append(c2)
            j += 2
        elif corpo[j] == '|' and depth == 0:
            parti.append(''.join(cur))
            cur = []
            j += 1
        else:
            cur.append(corpo[j])
            j += 1
    parti.append(''.join(cur))
    out = {}
    for p in parti[1:]:
        if '=' in p:
            k, v = p.split('=', 1)
            out[re.sub(r'[\s_\-]+', '', k.strip().lower())] = v.strip()
    return out


def senza_rumore(v):
    v = re.sub(r'<!--.*?-->', '', v, flags=re.S)
    v = re.sub(r'<ref[^>/]*>.*?</ref>', '', v, flags=re.S | re.I)
    v = re.sub(r'<ref[^>]*/>', '', v, flags=re.I)
    v = re.sub(r'\{\{\s*(plainlist|flatlist|unbulleted list|ubl)\s*\|', '\n', v, flags=re.I)
    v = re.sub(r'<br\s*/?>|<small>|</small>', '\n', v, flags=re.I)
    return v


NOMI_SQUADRA = re.compile(r"\s*\b(men's )?national (association )?(football|soccer) team\b", re.I)


def pulisci_nome(s):
    s = NOMI_SQUADRA.sub('', s).strip(' ,;')
    s = re.sub(r'\s+', ' ', s)
    return UNIFICA.get(SIGLE.get(s, s), SIGLE.get(s, s))


def voci(v, squadre=True):
    """Valore di un campo -> lista di {nome, link, codice, gol}."""
    out = []
    for riga in re.split(r'\n|^\s*\*', senza_rumore(v)):
        riga = riga.strip(' *\t')
        if not riga:
            continue
        link = None
        for m in re.finditer(r'\[\[([^\]|]+)(?:\|([^\]]*))?\]\]', riga):
            if re.match(r'(file|image|category):', m.group(1), re.I):
                continue
            link = (m.group(1).strip(), (m.group(2) or m.group(1)).strip())
            break
        codice = None
        m = re.search(r'\{\{\s*(?:fb|fb-rt|flagicon|flag|flagg)\s*\|\s*([^|}]+)', riga, re.I)
        if m:
            codice = m.group(1).strip()
        gol = None
        m = re.search(r'\(\s*(\d+)\s*goals?\s*\)', riga)
        if m:
            gol = int(m.group(1))
        prima = len(out)
        if link:
            nome = pulisci_nome(link[1]) if squadre else re.sub(r'\s+', ' ', link[1]).strip()
            out.append({'nome': nome, 'link': link[0], 'codice': codice, 'gol': gol})
        elif codice and not re.fullmatch(r'[A-Z]{2,3}', codice):
            out.append({'nome': pulisci_nome(codice), 'link': None, 'codice': None, 'gol': gol})
        else:
            semplice = re.sub(r'\{\{.*?\}\}', '', riga).strip(' ,;')   # testo senza collegamenti ("country = Italy")
            if semplice and len(semplice) < 40 and not re.search(r'\d|[\[\]{}<>]', semplice):
                out.append({'nome': pulisci_nome(semplice) if squadre else semplice, 'link': None, 'codice': codice, 'gol': gol})
        if squadre and len(out) == prima and codice and codice.upper() in SIGLE:
            out.append({'nome': SIGLE[codice.upper()], 'link': None, 'codice': codice, 'gol': gol})
    return [x for x in out if x['nome']]


def leggi_infobox(testo):
    ib = estrai_infobox(testo)
    if not ib:
        return None
    p = parametri(ib)
    def valori(chiavi, squadre=True):
        """Il primo campo (in ordine di priorita') che da' almeno una voce."""
        for k in chiavi:
            if p.get(k):
                x = voci(p[k], squadre)
                if x:
                    return x
        return []
    r = {'posizioni': {}}
    for pos, chiavi in CAMPI_POSIZIONE.items():
        x = valori(chiavi)
        if x:
            r['posizioni'][pos] = x
    r['ospiti'] = valori(CAMPI_OSPITE)
    r['capocannoniere'] = valori(CAMPI_CAPOCANNONIERE, False)
    r['miglior_giocatore'] = valori(CAMPI_MIGLIORE, False)
    # dove non c'e' la finale per il terzo posto le semifinaliste stanno in un campo a parte
    r['semifinaliste'] = valori(CAMPI_SEMIFINALISTE)
    r['campi'] = sorted(p)   # per capire come e' scritta una pagina che non si legge
    v = next((p[k] for k in CAMPI_SQUADRE if p.get(k)), None)
    m = re.search(r'\d+', senza_rumore(v)) if v else None
    r['squadre'] = int(m.group(0)) if m else None
    return r


def selftest():
    t = """{{Short description|x}}
{{Infobox international football competition
| tourney_name = 1990 FIFA World Cup
| country = Italy
| host_countries = {{flagicon|ITA}} [[Italy]]
| teams = 24 (from 5 confederations)
| champions = {{fb|FRG}} [[West Germany national football team|West Germany]] (3rd title)<ref>x</ref>
| runner-up = {{flagicon|ARG}} [[Argentina national football team|Argentina]]
| third = [[Italy national football team|Italy]]
| fourth = [[England national football team|England]]
| top scorer = [[Salvatore Schillaci]] (6 goals)
| player = [[Salvatore Schillaci]]
}}
text {{other}}"""
    r = leggi_infobox(t)
    assert r['posizioni'][1][0]['nome'] == 'West Germany' and r['posizioni'][1][0]['link'] == 'West Germany national football team', r
    assert r['posizioni'][2][0]['nome'] == 'Argentina' and r['posizioni'][4][0]['nome'] == 'England', r
    assert r['capocannoniere'][0] == {'nome': 'Salvatore Schillaci', 'link': 'Salvatore Schillaci', 'codice': None, 'gol': 6}, r
    assert r['ospiti'][0]['nome'] == 'Italy' and r['squadre'] == 24 and r['miglior_giocatore'][0]['nome'] == 'Salvatore Schillaci', r
    t2 = '{{Infobox football tournament season |hosts = {{plainlist|\n* [[Belgium]]\n* [[Netherlands]]\n}} |winner = [[France national football team|France]] |runners-up = [[Italy national football team|Italy]]\n |third place = [[Netherlands national football team|Netherlands]]<br />[[Portugal national football team|Portugal]] |top_scorers = [[Patrick Kluivert]]<br>[[Savo Milošević]] (5 goals each)}}'
    r = leggi_infobox(t2)
    assert [x['nome'] for x in r['ospiti']] == ['Belgium', 'Netherlands'], r
    assert r['posizioni'][1][0]['nome'] == 'France' and [x['nome'] for x in r['posizioni'][3]] == ['Netherlands', 'Portugal'], r
    assert 4 not in r['posizioni'] and [x['nome'] for x in r['capocannoniere']] == ['Patrick Kluivert', 'Savo Milošević'], r
    assert leggi_infobox('niente') is None
    r = leggi_infobox('{{Infobox international football competition |champions = {{fb|URU}} URU |runners-up = [[Argentina national football team|ARG]] |third = [[Côte d\'Ivoire national football team|Côte d\'Ivoire]] |semifinalists = [[England]]<br>[[France]] |top scorer = [[Ali Daei]] (8 goals)}}')
    assert r['posizioni'][1][0]['nome'] == 'Uruguay' and r['posizioni'][2][0]['nome'] == 'Argentina' and r['posizioni'][3][0]['nome'] == 'Ivory Coast', r
    assert [x['nome'] for x in r['semifinaliste']] == ['England', 'France'] and r['capocannoniere'][0]['nome'] == 'Ali Daei' and 'champions' in r['campi'], r
    assert not edizione_principale('2009 African Nations Championship', 2009, 'x')
    r = leggi_infobox('{{Infobox football tournament |championsother = [[Senegal]] |runnerupother = {{fb|EGY}} |thirdplaceother = [[England]]<br>[[France]] }}')
    assert r['posizioni'][1][0]['nome'] == 'Senegal' and r['posizioni'][2][0]['nome'] == 'Egypt' and [x['nome'] for x in r['posizioni'][3]] == ['England', 'France'], r
    assert edizione_principale('1990 FIFA World Cup', 1990, 'x') and not edizione_principale('2014 FIFA World Cup qualification – UEFA Group C', 2014, 'x')
    assert not edizione_principale('2018–19 UEFA Nations League A', 2018, 'x') and not edizione_principale('2019 UEFA Nations League Finals', 2019, 'x')
    assert not edizione_principale('list of 1956 South American Championship squads', 1956, 'x') and not edizione_principale('2030 FIFA World Cup', 2030, 'x')
    assert edizione_principale('2018–19 UEFA Nations League', 2018, 'x') and edizione_principale('Copa América', 2016, 'x')
    assert anno_dal_nome('UEFA Euro 2020', 2021) == 2020 and anno_dal_nome('Copa América', 2016) == 2016
    print('selftest ok')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--in', dest='ingresso', default='competizioni-grezzo.json')
    ap.add_argument('--out', default='competizioni-wikipedia.json')
    ap.add_argument('--solo')
    ap.add_argument('--selftest', action='store_true')
    a = ap.parse_args()
    if a.selftest:
        return selftest()
    grezzo = json.load(open(a.ingresso, encoding='utf-8'))
    scelte = []   # (torneo, id, nome, anno)
    for torneo, d in grezzo.items():
        if a.solo and a.solo != torneo:
            continue
        for i, e in d['edizioni'].items():
            if edizione_principale(e['nome'], e['anno'], torneo):
                scelte.append((torneo, i, e['nome'], anno_dal_nome(e['nome'], e['anno'])))
    print(f'{len(scelte)} edizioni da leggere')
    titoli = titoli_inglesi([s[1] for s in scelte])
    risultato, scarti = {}, []
    for n, (torneo, i, nome, anno) in enumerate(scelte, 1):
        t = titoli.get(i)
        if not t:
            scarti.append(f'{torneo} | {i} | {nome}: nessuna pagina inglese')
            continue
        info = leggi_infobox(wikitesto(t))
        if not info or 1 not in info['posizioni']:
            scarti.append(f"{torneo} | {i} | {nome} ({t}): infobox senza vincitrice; campi: {', '.join(info['campi']) if info else 'nessun infobox'}")
            continue
        risultato[i] = {'torneo': torneo, 'nome': nome, 'anno': anno, 'pagina': t, **info}
        if n % 20 == 0:
            print(f'  {n}/{len(scelte)}')
        time.sleep(0.15)
    ignote = sorted({x['nome'] for r in risultato.values() for ps in r['posizioni'].values() for x in ps if re.fullmatch(r'[A-Z]{2,4}', x['nome'])})
    if ignote:
        scarti.append('SIGLE NON RICONOSCIUTE: ' + ', '.join(ignote))
    with open(a.out, 'w', encoding='utf-8') as f:
        json.dump(risultato, f, ensure_ascii=False, indent=1)
    with open('competizioni-wikipedia-revisione.txt', 'w', encoding='utf-8') as f:
        f.write('\n'.join(scarti))
    per = {}
    for r in risultato.values():
        c = per.setdefault(r['torneo'], [0, 0, 0, 0])
        c[0] += 1
        c[1] += bool(r['ospiti'])
        c[2] += bool(r['capocannoniere'])
        c[3] += 4 in r['posizioni']
    print('\nTorneo: edizioni lette | con ospite | con capocannoniere | con quarta')
    for t, c in per.items():
        print(f'  {t}: {c[0]} | {c[1]} | {c[2]} | {c[3]}')
    print(f'Scartate: {len(scarti)} (vedi competizioni-wikipedia-revisione.txt)')


if __name__ == '__main__':
    main()
