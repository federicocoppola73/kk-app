#!/usr/bin/env python3
"""Prepara il dataset delle competizioni per kk-data (scaricato dall'app on demand, come club e stadi).

Uso (dal proprio computer, nella cartella tools/competizioni, con i due file dei passi precedenti accanto):
    python pubblica_competizioni.py --out ..\\..\\..\\kk-data\\generated\\wikidata-competitions

Entrata:  competizioni-wikipedia.json  (infobox: podio, ospiti, capocannoniere, miglior giocatore)
          competizioni-squadre.json    (ct di ogni squadra, classifica finale dei Mondiali, elenco partecipanti)
Uscita:   competizioni.json + manifest.json (versione = hash, sha256 per file) + competizioni-nomi-mancanti.txt

competizioni.json:
  tornei:   { codice: { en, it, es, fr, de } }
  squadre:  { nome inglese: { c: codice ISO per la bandiera o "", n: { it, es, fr, de } } }   (en = la chiave)
  edizioni: [ { i: id Wikidata, t: codice torneo, y: "1990" o "2018-19", h: [Paesi ospitanti], a: [tutte le partecipanti],
                p: { squadra: esito }, c: { squadra: ct }, s: [capocannoniere], m: [miglior giocatore], n: numero squadre } ]
Esiti: 1 vincitrice, 2 finalista, 3 terza, 4 quarta, sf semifinalista, qf quarti, r32 sedicesimi, r16 ottavi,
       g2 secondo girone, g eliminata nel girone.
"""
import argparse, datetime, hashlib, json, os, re

FONTE = 'Wikipedia (CC BY-SA 4.0), https://en.wikipedia.org, e Wikidata (CC0 1.0), https://www.wikidata.org'

TORNEI = {
    'FIFA World Cup': ('wc', 'FIFA World Cup', 'Mondiali', 'Mundial', 'Coupe du monde', 'Weltmeisterschaft'),
    'UEFA European Championship': ('euro', 'European Championship', 'Europei', 'Eurocopa', "Championnat d'Europe", 'Europameisterschaft'),
    'Copa América': ('copa', 'Copa América', 'Copa América', 'Copa América', 'Copa América', 'Copa América'),
    'Africa Cup of Nations': ('afcon', 'Africa Cup of Nations', "Coppa d'Africa", 'Copa Africana de Naciones', "Coupe d'Afrique des nations", 'Afrika-Cup'),
    'AFC Asian Cup': ('asian', 'AFC Asian Cup', "Coppa d'Asia", 'Copa Asiática', "Coupe d'Asie des nations", 'Asienmeisterschaft'),
    'CONCACAF Gold Cup': ('gold', 'CONCACAF Gold Cup', 'Gold Cup', 'Copa Oro', 'Gold Cup', 'Gold Cup'),
    'UEFA Nations League': ('unl', 'UEFA Nations League', 'Nations League', 'Liga de Naciones de la UEFA', 'Ligue des nations de l’UEFA', 'UEFA Nations League'),
    'FIFA Confederations Cup': ('conf', 'Confederations Cup', 'Confederations Cup', 'Copa Confederaciones', 'Coupe des confédérations', 'Konföderationen-Pokal'),
    'OFC Nations Cup': ('ofc', 'OFC Nations Cup', "Coppa d'Oceania", 'Copa de las Naciones de la OFC', "Coupe d'Océanie des nations", 'Ozeanienmeisterschaft'),
    'CONCACAF Nations League': ('cunl', 'CONCACAF Nations League', 'Nations League CONCACAF', 'Liga de Naciones de la Concacaf', 'Ligue des nations de la CONCACAF', 'CONCACAF Nations League'),
}

# nome inglese; italiano; spagnolo; francese; tedesco; codice bandiera (vuoto = uguale all'inglese / nessuna bandiera moderna)
SQUADRE = """Algeria;Algeria;Argelia;Algérie;Algerien;DZ
Angola;;;;;AO
Argentina;;;;;AR
Australia;;;Australie;;AU
Austria;;;Autriche;Österreich;AT
Azerbaijan;Azerbaigian;Azerbaiyán;Azerbaïdjan;Aserbaidschan;AZ
Bahrain;Bahrein;Baréin;Bahreïn;;BH
Belgium;Belgio;Bélgica;Belgique;Belgien;BE
Bolivia;;;Bolivie;;BO
Bosnia and Herzegovina;Bosnia ed Erzegovina;Bosnia y Herzegovina;Bosnie-Herzégovine;Bosnien und Herzegowina;BA
Brazil;Brasile;Brasil;Brésil;Brasilien;BR
Bulgaria;;;Bulgarie;Bulgarien;BG
Burkina Faso;;;;;BF
Cameroon;Camerun;Camerún;Cameroun;Kamerun;CM
Canada;;Canadá;;Kanada;CA
Cape Verde;Capo Verde;Cabo Verde;Cap-Vert;Kap Verde;CV
Chile;;;Chili;;CL
China;Cina;;Chine;;CN
Colombia;;;Colombie;Kolumbien;CO
Congo;;;;Republik Kongo;CG
Costa Rica;;;;;CR
Croatia;Croazia;Croacia;Croatie;Kroatien;HR
Cuba;;;;;CU
Curaçao;;;;;CW
Czechia;Cechia;Chequia;Tchéquie;Tschechien;CZ
Czechoslovakia;Cecoslovacchia;Checoslovaquia;Tchécoslovaquie;Tschechoslowakei;
DR Congo;RD del Congo;RD del Congo;RD Congo;DR Kongo;CD
Denmark;Danimarca;Dinamarca;Danemark;Dänemark;DK
Dutch East Indies;Indie orientali olandesi;Indias Orientales Neerlandesas;Indes orientales néerlandaises;Niederländisch-Indien;
East Germany;Germania Est;Alemania Oriental;Allemagne de l'Est;DDR;
Ecuador;;;Équateur;;EC
Egypt;Egitto;Egipto;Égypte;Ägypten;EG
El Salvador;;;Salvador;;SV
England;Inghilterra;Inglaterra;Angleterre;;GB-ENG
Equatorial Guinea;Guinea Equatoriale;Guinea Ecuatorial;Guinée équatoriale;Äquatorialguinea;GQ
Ethiopia;Etiopia;Etiopía;Éthiopie;Äthiopien;ET
FR Yugoslavia;RF di Jugoslavia;RF de Yugoslavia;RF de Yougoslavie;BR Jugoslawien;
Fiji;Figi;Fiyi;Fidji;Fidschi;FJ
France;Francia;;;Frankreich;FR
Gabon;;Gabón;;Gabun;GA
Germany;Germania;Alemania;Allemagne;Deutschland;DE
Ghana;;;;;GH
Greece;Grecia;;Grèce;Griechenland;GR
Guatemala;;;;;GT
Guinea;;;Guinée;;GN
Haiti;;Haití;Haïti;;HT
Honduras;;;;;HN
Hong Kong;;;;;HK
Hungary;Ungheria;Hungría;Hongrie;Ungarn;HU
Iceland;Islanda;Islandia;Islande;Island;IS
India;;;Inde;Indien;IN
Indonesia;;;Indonésie;;ID
Iran;;Irán;;;IR
Iraq;;Irak;;;IQ
Israel;Israele;;Israël;;IL
Italy;Italia;Italia;Italie;Italien;IT
Ivory Coast;Costa d'Avorio;Costa de Marfil;Côte d'Ivoire;Elfenbeinküste;CI
Jamaica;Giamaica;;Jamaïque;;JM
Japan;Giappone;Japón;Japon;;JP
Jordan;Giordania;Jordania;Jordanie;Jordanien;JO
Kuwait;;;Koweït;;KW
Lebanon;Libano;Líbano;Liban;Libanon;LB
Libya;Libia;;Libye;Libyen;LY
Mali;;Malí;;;ML
Mexico;Messico;México;Mexique;Mexiko;MX
Morocco;Marocco;Marruecos;Maroc;Marokko;MA
Netherlands;Paesi Bassi;Países Bajos;Pays-Bas;Niederlande;NL
Netherlands Antilles;Antille olandesi;Antillas Neerlandesas;Antilles néerlandaises;Niederländische Antillen;
New Caledonia;Nuova Caledonia;Nueva Caledonia;Nouvelle-Calédonie;Neukaledonien;NC
New Hebrides;Nuove Ebridi;Nuevas Hébridas;Nouvelles-Hébrides;Neue Hebriden;
New Zealand;Nuova Zelanda;Nueva Zelanda;Nouvelle-Zélande;Neuseeland;NZ
Nigeria;;;Nigéria;;NG
North Korea;Corea del Nord;Corea del Norte;Corée du Nord;Nordkorea;KP
Northern Ireland;Irlanda del Nord;Irlanda del Norte;Irlande du Nord;Nordirland;GB-NIR
Norway;Norvegia;Noruega;Norvège;Norwegen;NO
Panama;;Panamá;;;PA
Papua New Guinea;Papua Nuova Guinea;Papúa Nueva Guinea;Papouasie-Nouvelle-Guinée;Papua-Neuguinea;PG
Paraguay;;;;;PY
Peru;Perù;Perú;Pérou;;PE
Poland;Polonia;;Pologne;Polen;PL
Portugal;Portogallo;;;;PT
Qatar;;Catar;;Katar;QA
Republic of Ireland;Irlanda;Irlanda;Irlande;Irland;IE
Romania;;Rumanía;Roumanie;Rumänien;RO
Russia;;Rusia;Russie;Russland;RU
Saudi Arabia;Arabia Saudita;Arabia Saudí;Arabie saoudite;Saudi-Arabien;SA
Scotland;Scozia;Escocia;Écosse;Schottland;GB-SCT
Senegal;;;Sénégal;;SN
Serbia;;;Serbie;;RS
Serbia and Montenegro;Serbia e Montenegro;Serbia y Montenegro;Serbie-et-Monténégro;Serbien und Montenegro;
Singapore;;Singapur;Singapour;Singapur;SG
Slovakia;Slovacchia;Eslovaquia;Slovaquie;Slowakei;SK
Slovenia;;Eslovenia;Slovénie;Slowenien;SI
Solomon Islands;Isole Salomone;Islas Salomón;Îles Salomon;Salomonen;SB
South Africa;Sudafrica;Sudáfrica;Afrique du Sud;Südafrika;ZA
South Korea;Corea del Sud;Corea del Sur;Corée du Sud;Südkorea;KR
South Vietnam;Vietnam del Sud;Vietnam del Sur;Viêt Nam du Sud;Südvietnam;
Soviet Union;Unione Sovietica;Unión Soviética;Union soviétique;Sowjetunion;
Spain;Spagna;España;Espagne;Spanien;ES
Sudan;;Sudán;Soudan;;SD
Sweden;Svezia;Suecia;Suède;Schweden;SE
Switzerland;Svizzera;Suiza;Suisse;Schweiz;CH
Tahiti;;;;;PF
Togo;;;;;TG
Trinidad and Tobago;Trinidad e Tobago;Trinidad y Tobago;Trinité-et-Tobago;Trinidad und Tobago;TT
Tunisia;;Túnez;Tunisie;Tunesien;TN
Turkey;Turchia;Turquía;Turquie;Türkei;TR
Uganda;;;Ouganda;;UG
Ukraine;Ucraina;Ucrania;;;UA
United Arab Emirates;Emirati Arabi Uniti;Emiratos Árabes Unidos;Émirats arabes unis;Vereinigte Arabische Emirate;AE
United Arab Republic;Repubblica Araba Unita;República Árabe Unida;République arabe unie;Vereinigte Arabische Republik;
United States;Stati Uniti;Estados Unidos;États-Unis;USA;US
Uruguay;;;;;UY
Uzbekistan;;Uzbekistán;Ouzbékistan;Usbekistan;UZ
Vanuatu;;;;;VU
Venezuela;;;;;VE
Wales;Galles;Gales;Pays de Galles;;GB-WLS
West Germany;Germania Ovest;Alemania Occidental;Allemagne de l'Ouest;Westdeutschland;
Yugoslavia;Jugoslavia;;Yougoslavie;Jugoslawien;
Zaire;;;Zaïre;;
Zambia;;;Zambie;Sambia;ZM
Albania;;;Albanie;;AL
Bangladesh;;;;;BD
Belize;;Belice;;;BZ
Benin;;Benín;Bénin;;BJ
Bermuda;;Bermudas;Bermudes;;BM
Botswana;;;;;BW
Burma;Birmania;Birmania;Birmanie;Birma;MM
Burundi;;;;;BI
CIS;CSI;CEI;CEI;GUS;
Comoros;Comore;Comoras;Comores;Komoren;KM
Cook Islands;Isole Cook;Islas Cook;Îles Cook;Cookinseln;CK
Dominican Republic;Repubblica Dominicana;República Dominicana;République dominicaine;Dominikanische Republik;DO
Finland;Finlandia;;Finlande;Finnland;FI
French Guiana;Guyana francese;Guayana Francesa;Guyane;Französisch-Guayana;GF
Gambia;;;Gambie;;GM
Georgia;;;Géorgie;Georgien;GE
Grenada;;Granada;Grenade;;GD
Guadeloupe;Guadalupa;Guadalupe;;;GP
Guinea-Bissau;;Guinea-Bisáu;Guinée-Bissau;;GW
Guyana;;;;;GY
Kenya;;;;Kenia;KE
Khmer Republic;Repubblica Khmer;República Jemer;République khmère;Khmer-Republik;
Kyrgyzstan;Kirghizistan;Kirguistán;Kirghizistan;Kirgisistan;KG
Latvia;Lettonia;Letonia;Lettonie;Lettland;LV
Liberia;;;Libéria;;LR
Madagascar;;;;;MG
Malawi;;;;;MW
Malaysia;Malesia;Malasia;Malaisie;;MY
Martinique;Martinica;;;;MQ
Mauritania;;;Mauritanie;;MR
Mozambique;Mozambico;;;Mosambik;MZ
Namibia;;;Namibie;;NA
Nicaragua;;;;;NI
Niger;;Níger;;;NE
North Macedonia;Macedonia del Nord;Macedonia del Norte;Macédoine du Nord;Nordmazedonien;MK
Oman;;Omán;;;OM
Palestine;Palestina;;;Palästina;PS
Philippines;Filippine;Filipinas;;Philippinen;PH
Republic of China;Repubblica di Cina;República de China;République de Chine;Republik China;TW
Rwanda;;Ruanda;;Ruanda;RW
Saint Kitts and Nevis;Saint Kitts e Nevis;San Cristóbal y Nieves;Saint-Christophe-et-Niévès;St. Kitts und Nevis;KN
Saint Vincent and the Grenadines;Saint Vincent e Grenadine;San Vicente y las Granadinas;Saint-Vincent-et-les-Grenadines;St. Vincent und die Grenadinen;VC
Samoa;;;;;WS
Sierra Leone;;;;;SL
South Yemen;Yemen del Sud;Yemen del Sur;Yémen du Sud;Südjemen;
Suriname;;Surinam;;;SR
Syria;Siria;;Syrie;Syrien;SY
Tajikistan;Tagikistan;Tayikistán;Tadjikistan;Tadschikistan;TJ
Tanzania;;;Tanzanie;;TZ
Thailand;Thailandia;Tailandia;Thaïlande;;TH
Turkmenistan;;Turkmenistán;Turkménistan;;TM
Upper Volta;Alto Volta;;Haute-Volta;Obervolta;
Vietnam;;;Viêt Nam;;VN
Yemen;;;Yémen;Jemen;YE
Zimbabwe;;;;Simbabwe;ZW"""

# alias: nome visto nelle pagine -> nome della tabella
ALIAS = {'Northeast Germany': 'West Germany', 'China PR': 'China', 'Republic of the Congo': 'Congo', 'Czech Republic': 'Czechia', 'Swaziland': 'Eswatini',
         'Korea Republic': 'South Korea', 'IR Iran': 'Iran', 'USA': 'United States', "Côte d'Ivoire": 'Ivory Coast',
         "Cote d'Ivoire": 'Ivory Coast', 'THA': 'Thailand', 'Congo DR': 'DR Congo', 'Congo-Kinshasa': 'DR Congo',
         'Congo-Léopoldville': 'DR Congo', 'Congo-Brazzaville': 'Congo'}


# Continente (geografico) di ogni nazionale: EU Europa, AS Asia, AF Africa, NA Nord e Centro America con Caraibi, SA Sud America, OC Oceania.
_CONT_ISO = {
    'EU': 'AL AT AZ BE BA BG HR CZ DK GB-ENG FI FR GE DE GR HU IS IE IT LV MK NL GB-NIR NO PL PT RO RU GB-SCT RS SK SI ES SE CH TR UA GB-WLS',
    'AS': 'BH BD MM KH CN HK IN ID IR IQ IL JP JO KW KG LB MY OM PS PH QA TW SA SG KR KP SY TJ TH TM AE UZ VN YE',
    'AF': 'DZ AO BJ BW BF BI CM CV KM CG CD CI EG GQ ET GA GM GH GN GW KE LR LY MG MW ML MR MA MZ NA NE NG RW SN SL ZA SD TZ TG TN UG ZM ZW',
    'NA': 'BZ BM CA CR CU CW DO SV GD GP GT HT HN JM MQ MX NI PA KN VC TT US',
    'SA': 'AR BO BR CL CO EC GF GY PY PE SR UY VE',
    'OC': 'AU CK FJ NC NZ PG PF WS SB VU',
}
_CONT_NOME = {
    'CIS': 'EU', 'Czechoslovakia': 'EU', 'East Germany': 'EU', 'West Germany': 'EU', 'Soviet Union': 'EU', 'Yugoslavia': 'EU',
    'FR Yugoslavia': 'EU', 'Serbia and Montenegro': 'EU', 'Zaire': 'AF', 'United Arab Republic': 'AF', 'Upper Volta': 'AF',
    'Dutch East Indies': 'AS', 'Khmer Republic': 'AS', 'South Vietnam': 'AS', 'South Yemen': 'AS',
    'Netherlands Antilles': 'NA', 'New Hebrides': 'OC',
}
_CONT_DI = {iso: c for c, codici in _CONT_ISO.items() for iso in codici.split()}


_PARTICELLE = {'van', 'von', 'de', 'da', 'di', 'do', 'dos', 'das', 'del', 'della', 'der', 'den', 'ter', 'ten', 'le', 'la', 'el', 'al', 'ben', 'bin', 'abu', 'mac', 'st.', 'dal', 'dei', 'lo', 'y'}
_SUFFISSI = {'jr.', 'jr', 'sr.', 'sr', 'junior', 'júnior', 'i', 'ii', 'iii', 'iv'}
# Per questi Paesi il cognome viene prima o l'ordine e' incerto: si mostra il nome come scritto.
_NOME_COMPLETO = {'KR', 'KP', 'CN', 'HK', 'TW', 'VN'}


def cognome(nome, iso=''):
    """Cognome di un calciatore dal nome intero ("Franco Baresi" -> "Baresi", "Ruud van Basten" -> "van Basten"); un nome solo resta com'e'."""
    parole = nome.replace('\xa0', ' ').split()
    if len(parole) <= 1 or iso in _NOME_COMPLETO:
        return nome.strip()
    while len(parole) > 1 and parole[-1].lower() in _SUFFISSI:
        parole.pop()
    i = len(parole) - 1
    while i > 0 and parole[i - 1].lower() in _PARTICELLE:
        i -= 1
    return ' '.join(parole[i:])


def continente(nome, iso):
    return _CONT_NOME.get(nome) or _CONT_DI.get(iso, '')


def tabella_squadre():
    out = {}
    for riga in SQUADRE.split('\n'):
        en, it, es, fr, de, iso = (riga.split(';') + [''] * 6)[:6]
        out[en] = {'c': iso, 'k': continente(en, iso), 'n': {'it': it or en, 'es': es or en, 'fr': fr or en, 'de': de or en}}
    return out


def nome_squadra(n):
    n = (n or '').strip()
    return ALIAS.get(n, n)


def squadra_valida(n):
    """Scarta i residui del parser (lettere dei gironi, numeri, vuoti)."""
    return bool(n) and len(n) > 1 and not re.fullmatch(r'[\d\W]+', n)


def codice_esito(testo):
    t = re.sub(r'\s+', ' ', (testo or '').lower()).replace('inquarter', 'in quarter').replace('inround', 'in round').replace('ingroup', 'in group')
    if 'champion' in t:
        return '1'
    if 'runner' in t:
        return '2'
    if 'third' in t:
        return '3'
    if 'fourth' in t:
        return '4'
    if 'quarter' in t:
        return 'qf'
    if 'round of 32' in t:
        return 'r32'
    if 'round of 16' in t:
        return 'r16'
    if 'second group' in t or 'second round' in t:
        return 'g2'
    if 'group' in t:
        return 'g'
    return None


def anno_etichetta(nome, anno):
    m = re.match(r'(\d{4})\s*[–-]\s*(\d{2,4})', nome or '')
    if m:
        return f"{m.group(1)}-{m.group(2)[-2:]}"
    m = re.match(r'(\d{4})', nome or '')
    return m.group(1) if m else (str(anno) if anno else '')


def nomi_di(lista):
    return [nome_squadra(x['nome']) for x in (lista or []) if x.get('nome')]


def persone(lista):
    return [x['nome'] for x in (lista or []) if x.get('nome')]


def edizione(idw, w, sq):
    """Un'edizione nel formato compatto, o None se non ha un podio leggibile."""
    sq = sq or {}
    p = {}
    pos = w.get('posizioni') or {}
    for codice in ('1', '2', '3', '4'):
        squadre = [nome_squadra(n) for n in nomi_di(pos.get(codice)) if squadra_valida(nome_squadra(n))]
        for n in squadre:
            # due squadre in "terza": sono le semifinaliste di un torneo senza finale per il 3 posto
            p.setdefault(n, 'sf' if codice == '3' and len(squadre) > 1 else codice)
    for n in nomi_di(w.get('semifinaliste')):
        if squadra_valida(n):
            p.setdefault(n, 'sf')
    # classifica completa (Mondiali): completa gli esiti; il podio dell'infobox resta quello che vale
    for r in sq.get('classifica') or []:
        n, c = nome_squadra(r.get('squadra')), codice_esito(r.get('esito'))
        if squadra_valida(n) and c and n not in p:
            p[n] = c
    if '1' not in p.values() or not p:
        return None
    ct = {nome_squadra(t): v[0] for t, v in (sq.get('coach') or {}).items() if v and squadra_valida(nome_squadra(t))}
    tutte = {nome_squadra(t) for t in (sq.get('partecipanti') or list((sq.get('coach') or {})))} | set(p)
    tutte = sorted(t for t in tutte if squadra_valida(t))
    codice_torneo = TORNEI[w['torneo']][0]
    tab = tabella_squadre()
    iso_di = lambda t: (tab.get(t) or {}).get('c', '')
    gioc = {}
    for t, v in (sq.get('giocatori') or {}).items():
        t = nome_squadra(t)
        if t in tutte and v:
            gioc.setdefault(t, [cognome(x, iso_di(t)) for x in v[:2]])
    return {'i': idw, 't': codice_torneo, 'y': anno_etichetta(w.get('nome'), w.get('anno')),
            'h': [n for n in nomi_di(w.get('ospiti')) if squadra_valida(n)],
            'a': tutte, 'p': p, 'c': {t: v for t, v in ct.items() if t in tutte},
            'g': gioc,
            's': persone(w.get('capocannoniere'))[:3], 'm': persone(w.get('miglior_giocatore'))[:2],
            'n': w.get('squadre') if isinstance(w.get('squadre'), int) else len(tutte)}


def costruisci(wiki, squadre):
    tab = tabella_squadre()
    edizioni, mancanti = [], set()
    for idw, w in wiki.items():
        if w.get('torneo') not in TORNEI:
            continue
        e = edizione(idw, w, squadre.get(idw))
        if not e:
            continue
        edizioni.append(e)
    edizioni.sort(key=lambda e: (e['t'], e['y']))
    usate = {n for e in edizioni for n in set(e['a']) | set(e['h'])}
    out_sq = {}
    for n in sorted(usate):
        if n in tab:
            out_sq[n] = tab[n]
        else:
            mancanti.add(n)
            out_sq[n] = {'c': '', 'k': continente(n, ''), 'n': {l: n for l in ('it', 'es', 'fr', 'de')}}
    tornei = {t[0]: dict(zip(('en', 'it', 'es', 'fr', 'de'), t[1:])) for t in TORNEI.values()}
    return {'tornei': tornei, 'squadre': out_sq, 'edizioni': edizioni}, sorted(mancanti)


def scrivi(dati, mancanti, out):
    os.makedirs(out, exist_ok=True)
    raw = json.dumps(dati, ensure_ascii=False, separators=(',', ':')).encode('utf-8')
    with open(os.path.join(out, 'competizioni.json'), 'wb') as f:
        f.write(raw)
    sha = hashlib.sha256(raw).hexdigest()
    manifest = {'versione': sha[:12], 'creato': datetime.date.today().isoformat(), 'fonte': FONTE,
                'edizioni': len(dati['edizioni']), 'squadre': len(dati['squadre']),
                'file': [{'nome': 'competizioni.json', 'byte': len(raw), 'sha256': sha}]}
    with open(os.path.join(out, 'manifest.json'), 'w', encoding='utf-8') as f:
        json.dump(manifest, f, ensure_ascii=False, indent=1)
    with open('competizioni-nomi-mancanti.txt', 'w', encoding='utf-8') as f:
        f.write('\n'.join(mancanti))
    return manifest


def selftest():
    w = {'torneo': 'FIFA World Cup', 'nome': '1990 FIFA World Cup', 'anno': 1990, 'squadre': 24,
         'posizioni': {'1': [{'nome': 'West Germany'}], '2': [{'nome': 'Argentina'}], '3': [{'nome': 'Italy'}], '4': [{'nome': 'England'}]},
         'ospiti': [{'nome': 'Italy'}], 'capocannoniere': [{'nome': 'Salvatore Schillaci'}], 'miglior_giocatore': [], 'semifinaliste': []}
    s = {'coach': {'Italy': ['Azeglio Vicini'], 'Cameroon': ['Valery Nepomnyashchy'], 'China PR': ['X']},
         'classifica': [{'pos': 1, 'squadra': 'West Germany', 'esito': 'Champions'}, {'pos': 5, 'squadra': 'Cameroon', 'esito': 'Eliminated inquarterfinals'},
                        {'pos': 9, 'squadra': 'B', 'esito': 'Champions'}, {'pos': 17, 'squadra': 'Egypt', 'esito': 'Eliminated ingroup stage'}],
         'partecipanti': ['Italy', 'Cameroon', 'Egypt', 'China PR']}
    e = edizione('Q1', w, s)
    assert e['p'] == {'West Germany': '1', 'Argentina': '2', 'Italy': '3', 'England': '4', 'Cameroon': 'qf', 'Egypt': 'g'}, e['p']
    assert e['y'] == '1990' and e['h'] == ['Italy'] and e['c']['Italy'] == 'Azeglio Vicini' and 'China' in e['a'], e
    w2 = dict(w, torneo='UEFA European Championship', nome='UEFA Euro 2000', posizioni={'1': [{'nome': 'France'}], '2': [{'nome': 'Italy'}], '3': [{'nome': 'Portugal'}, {'nome': 'Netherlands'}]})
    assert edizione('Q2', w2, None)['p'] == {'France': '1', 'Italy': '2', 'Portugal': 'sf', 'Netherlands': 'sf'}
    assert anno_etichetta('2018–19 UEFA Nations League', 2018) == '2018-19'
    assert codice_esito('Eliminated inround of 16') == 'r16' and codice_esito('Advance to knockout stage') is None
    tab = tabella_squadre()
    for n in ('Burma', 'Khmer Republic', 'Thailand', 'Zimbabwe', 'Albania'):
        assert n in tab, n
    assert nome_squadra('THA') == 'Thailand' and nome_squadra('Congo-Kinshasa') == 'DR Congo' and tab['Burma']['n']['it'] == 'Birmania'
    assert all(len(r.split(';')) == 6 for r in SQUADRE.split('\n')), [r for r in SQUADRE.split('\n') if len(r.split(';')) != 6]
    assert all(v['k'] for v in tab.values()), [n for n, v in tab.items() if not v['k']]
    assert cognome('Franco Baresi') == 'Baresi' and cognome('Marco van Basten') == 'van Basten' and cognome('Pelé') == 'Pelé'
    assert cognome('Neymar Jr.') == 'Neymar' and cognome('Park Ji-sung', 'KR') == 'Park Ji-sung' and cognome('Juan Carlos de la Cruz') == 'de la Cruz'
    assert cognome('Vidal I') == 'Vidal' and nome_squadra('Northeast Germany') == 'West Germany'
    print('selftest ok')


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--wiki', default='competizioni-wikipedia.json')
    ap.add_argument('--squadre', default='competizioni-squadre.json')
    ap.add_argument('--out', default='wikidata-competitions')
    ap.add_argument('--selftest', action='store_true')
    a = ap.parse_args()
    if a.selftest:
        return selftest()
    wiki = json.load(open(a.wiki, encoding='utf-8'))
    squadre = json.load(open(a.squadre, encoding='utf-8'))
    dati, mancanti = costruisci(wiki, squadre)
    m = scrivi(dati, mancanti, a.out)
    print(f"Edizioni: {m['edizioni']}  squadre: {m['squadre']}  versione: {m['versione']}  ({m['file'][0]['byte']} byte)")
    per_torneo = {}
    for e in dati['edizioni']:
        per_torneo[e['t']] = per_torneo.get(e['t'], 0) + 1
    print('Per torneo:', per_torneo)
    coppie = sum(len(e['p']) for e in dati['edizioni'])
    print(f"Coppie edizione-squadra con esito noto: {coppie}")
    print(f"Nomi senza traduzione (vedi competizioni-nomi-mancanti.txt): {len(mancanti)}")


if __name__ == '__main__':
    main()
