#!/usr/bin/env python3
"""Cerca i colori sociali dei club che su Wikidata non li hanno, leggendo l'infobox delle voci Wikipedia
(tedesco, italiano, francese, spagnolo, portoghese, inglese, olandese, polacco: campo "colori" scritto a parole).

Uso:
    python colori_wikipedia.py club-stadi.json --out colori-wikipedia.json
    python colori_wikipedia.py --selftest

Scrive colori-wikipedia.json: { idClub: ["red", "white"] } da usare con pubblica_club_stadi.py (unisci con colori-manuali.json,
che ha sempre la precedenza), e colori-wikipedia-revisione.txt con cio' che e' stato scartato (parole non riconosciute, lingue in disaccordo).

Regole prudenti: un club entra solo se TUTTE le parole del campo sono colori riconosciuti e le lingue lette non si contraddicono.
I colori sono fatti, non opere protette; il testo delle voci e' CC BY-SA e qui si usa solo per leggere quei fatti.
"""
import argparse, json, re, sys, time, unicodedata, urllib.parse, urllib.request

UA = 'KitAndKick-data/1.0 (info.fc.developer@gmail.com)'
LINGUE = ['de', 'it', 'fr', 'es', 'pt', 'en', 'nl', 'pl']
CAMPI = {
    'de': ['vereinsfarben', 'farben'], 'it': ['colori', 'colori sociali'], 'fr': ['couleurs', 'couleur'],
    'es': ['colores', 'color'], 'pt': ['cores', 'cor'], 'en': ['colours', 'colors', 'colour', 'color'],
    'nl': ['kleuren', 'clubkleuren'], 'pl': ['barwy', 'kolory'],
}

# parole -> colore dell'app (senza accenti, minuscole). Le frasi lunghe si sostituiscono per prime.
FRASI = {
    'sky blue': 'sky blue', 'light blue': 'sky blue', 'bleu ciel': 'sky blue', 'azul celeste': 'sky blue', 'azul claro': 'sky blue',
    'navy blue': 'navy blue', 'dark blue': 'navy blue', 'bleu marine': 'navy blue', 'bleu fonce': 'navy blue', 'azul marino': 'navy blue',
    'azul oscuro': 'navy blue', 'blu scuro': 'navy blue', 'blu notte': 'navy blue', 'azul escuro': 'navy blue', 'donkerblauw': 'navy blue',
    'lichtblauw': 'sky blue', 'hellblau': 'sky blue', 'himmelblau': 'sky blue', 'dunkelblau': 'navy blue', 'marineblau': 'navy blue',
}
PAROLE = {
    'white': 'white', 'bianco': 'white', 'bianca': 'white', 'bianchi': 'white', 'bianche': 'white', 'weiss': 'white', 'blanc': 'white',
    'blanche': 'white', 'blanco': 'white', 'blanca': 'white', 'branco': 'white', 'branca': 'white', 'wit': 'white', 'bialy': 'white', 'biale': 'white',
    'red': 'red', 'rosso': 'red', 'rossa': 'red', 'rossi': 'red', 'rosse': 'red', 'rot': 'red', 'rouge': 'red', 'rojo': 'red', 'roja': 'red',
    'vermelho': 'red', 'vermelha': 'red', 'rood': 'red', 'czerwony': 'red', 'czerwone': 'red', 'carmesi': 'red',
    'blue': 'blue', 'blu': 'blue', 'azzurro': 'sky blue', 'azzurri': 'sky blue', 'blau': 'blue', 'bleu': 'blue', 'azul': 'blue', 'blauw': 'blue',
    'niebieski': 'blue', 'niebieskie': 'blue', 'celeste': 'sky blue', 'granate': 'maroon',
    'black': 'black', 'nero': 'black', 'nera': 'black', 'neri': 'black', 'nere': 'black', 'schwarz': 'black', 'noir': 'black', 'noire': 'black',
    'negro': 'black', 'negra': 'black', 'preto': 'black', 'preta': 'black', 'zwart': 'black', 'czarny': 'black', 'czarne': 'black',
    'yellow': 'yellow', 'giallo': 'yellow', 'gialla': 'yellow', 'gialli': 'yellow', 'gialle': 'yellow', 'gelb': 'yellow', 'jaune': 'yellow',
    'amarillo': 'yellow', 'amarilla': 'yellow', 'amarelo': 'yellow', 'amarela': 'yellow', 'geel': 'yellow', 'zolty': 'yellow', 'zolte': 'yellow',
    'green': 'green', 'verde': 'green', 'verdi': 'green', 'gruen': 'green', 'grun': 'green', 'vert': 'green', 'verte': 'green', 'groen': 'green',
    'zielony': 'green', 'zielone': 'green',
    'maroon': 'maroon', 'granata': 'maroon', 'grenat': 'maroon', 'bordeaux': 'maroon', 'weinrot': 'maroon', 'bordo': 'maroon', 'burgundy': 'maroon',
    'claret': 'maroon', 'bordowy': 'maroon', 'bordowe': 'maroon', 'vinho': 'maroon', 'grana': 'maroon',
    'purple': 'purple', 'viola': 'purple', 'violet': 'purple', 'violette': 'purple', 'lila': 'purple', 'violeta': 'purple', 'morado': 'purple',
    'morada': 'purple', 'paars': 'purple', 'fioletowy': 'purple', 'fioletowe': 'purple', 'roxo': 'purple', 'roxa': 'purple',
    'orange': 'orange', 'arancione': 'orange', 'arancio': 'orange', 'naranja': 'orange', 'laranja': 'orange', 'oranje': 'orange', 'pomaranczowy': 'orange',
    'gold': 'gold', 'oro': 'gold', 'dore': 'gold', 'doree': 'gold', 'dorado': 'gold', 'dorada': 'gold', 'dourado': 'gold', 'dourada': 'gold', 'goud': 'gold',
    'zloty': 'gold', 'zlote': 'gold',
    'pink': 'pink', 'rosa': 'pink', 'rose': 'pink', 'roze': 'pink', 'rozowy': 'pink', 'rozowe': 'pink',
    'grey': 'grey', 'gray': 'grey', 'grigio': 'grey', 'grigia': 'grey', 'grau': 'grey', 'gris': 'grey', 'grise': 'grey', 'cinza': 'grey', 'grijs': 'grey',
    'szary': 'grey', 'szare': 'grey',
    'brown': 'brown', 'marrone': 'brown', 'braun': 'brown', 'brun': 'brown', 'marron': 'brown', 'marrom': 'brown', 'bruin': 'brown', 'brazowy': 'brown',
    # parole composte italiane / sigle comuni
    'rossoblu': 'red blue', 'rossonero': 'red black', 'rossoneri': 'red black', 'biancorosso': 'white red', 'biancorossi': 'white red',
    'bianconero': 'white black', 'bianconeri': 'white black', 'giallorosso': 'yellow red', 'giallorossi': 'yellow red',
    'gialloblu': 'yellow blue', 'giallonero': 'yellow black', 'gialloneri': 'yellow black', 'biancoazzurro': 'white sky blue',
    'biancoazzurri': 'white sky blue', 'biancoverde': 'white green', 'biancoverdi': 'white green', 'biancoblu': 'white blue',
    'biancocelesti': 'white sky blue', 'biancoceleste': 'white sky blue', 'rossoverde': 'red green', 'verdeoro': 'green gold',
}
# Parole di collegamento che si possono ignorare
COLLEGAMENTI = {'und', 'et', 'e', 'y', 'i', 'and', 'en', 'oraz', 'a', 'con', 'mit', 'con', 'e', 'com', 'de', 'des', 'di'}


def normalizza(s):
    s = unicodedata.normalize('NFKD', s.lower())
    s = ''.join(ch for ch in s if not unicodedata.combining(ch))
    return s.replace('ß', 'ss').replace('ł', 'l').replace('ø', 'o')


def pulisci_wiki(v):
    v = re.sub(r'<!--.*?-->', ' ', v, flags=re.S)
    v = re.sub(r'<ref[^>]*?/>|<ref.*?</ref>', ' ', v, flags=re.S)
    v = re.sub(r'<[^>]+>', ' ', v)
    v = re.sub(r'\[\[(?:[^\]|]*\|)?([^\]]*)\]\]', r'\1', v)   # [[a|b]] -> b
    for _ in range(3):
        v = re.sub(r'\{\{[^{}]*\}\}', ' ', v)                    # modelli annidati
    return re.sub(r"'''?", '', v)


def colori_da_testo(testo):
    """-> (lista colori in ordine, parole non riconosciute). Vuota se non c'e' niente."""
    t = normalizza(pulisci_wiki(testo))
    for frase, col in FRASI.items():
        t = t.replace(frase, ' ' + col.replace(' ', '_') + ' ')
    parole = [p for p in re.split(r'[^a-z_]+', t) if p]
    out, ignote = [], []
    for p in parole:
        if p in COLLEGAMENTI:
            continue
        col = PAROLE.get(p, 'x') if '_' not in p else p.replace('_', ' ')
        if col == 'x':
            ignote.append(p)
            continue
        for c in rompi(col):
            if c not in out:
                out.append(c)
    return out, ignote


def rompi(col):
    """'red blue' -> [red, blue]; 'white sky blue' -> [white, sky blue]; 'sky blue' resta unito."""
    pezzi, i, res = col.split(' '), 0, []
    while i < len(pezzi):
        due = ' '.join(pezzi[i:i + 2])
        if due in ('sky blue', 'navy blue'):
            res.append(due); i += 2
        else:
            res.append(pezzi[i]); i += 1
    return res


def valore_campo(wikitext, lingua):
    """Primo campo dell'infobox con nome tra quelli noti per la lingua -> testo grezzo o None."""
    for nome in CAMPI[lingua]:
        m = re.search(r'^\s*\|\s*' + re.escape(nome) + r'\s*=\s*(.*?)(?=\n\s*\||\n\s*\}\})', wikitext, flags=re.I | re.S | re.M)
        if m and m.group(1).strip():
            return m.group(1).strip()
    return None


# ---------------------------------------------------------------- rete
def chiama(url, tentativi=5):
    for n in range(tentativi):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': UA})
            with urllib.request.urlopen(req, timeout=60) as r:
                return json.load(r)
        except Exception as e:
            if n == tentativi - 1:
                raise
            time.sleep(2 * (n + 1))


def sitelinks(ids):
    """{idClub: {lingua: titolo}}"""
    out = {}
    for i in range(0, len(ids), 50):
        blocco = ids[i:i + 50]
        url = ('https://www.wikidata.org/w/api.php?action=wbgetentities&props=sitelinks&format=json&sitefilter='
               + '|'.join(l + 'wiki' for l in LINGUE) + '&ids=' + '|'.join(blocco))
        for q, e in chiama(url).get('entities', {}).items():
            out[q] = {l: e['sitelinks'][l + 'wiki']['title'] for l in LINGUE if l + 'wiki' in e.get('sitelinks', {})}
        time.sleep(0.3)
    return out


def testi(lingua, titoli):
    """{titolo: wikitext} per una lingua, 20 voci per richiesta."""
    out = {}
    for i in range(0, len(titoli), 20):
        blocco = titoli[i:i + 20]
        url = (f'https://{lingua}.wikipedia.org/w/api.php?action=query&prop=revisions&rvprop=content&rvslots=main&format=json'
               '&formatversion=2&redirects=1&titles=' + urllib.parse.quote('|'.join(blocco)))
        dati = chiama(url).get('query', {})
        rid = {r['from']: r['to'] for r in dati.get('redirects', [])}
        norm = {r['from']: r['to'] for r in dati.get('normalized', [])}
        per_titolo = {}
        for p in dati.get('pages', []):
            if p.get('revisions'):
                per_titolo[p['title']] = p['revisions'][0]['slots']['main']['content']
        for t in blocco:
            fin = rid.get(norm.get(t, t), norm.get(t, t))
            if fin in per_titolo:
                out[t] = per_titolo[fin]
        time.sleep(0.3)
    return out


def main(percorso, uscita):
    dati = json.load(open(percorso, encoding='utf-8'))
    cand = [c for c in dati['club'] if not c['colori'] and c['fondato'] and c['citta']]
    ids = [c['id'] for c in cand]
    nomi = {c['id']: c['breve'] for c in cand}
    print(f'{len(ids)} club senza colori; cerco le voci Wikipedia...')
    sl = sitelinks(ids)
    letti = {i: {} for i in ids}      # id -> {lingua: (colori, ignote)}
    for lingua in LINGUE:
        titoli = {i: sl[i][lingua] for i in ids if i in sl and lingua in sl[i]}
        if not titoli:
            continue
        print(f'  {lingua}: {len(titoli)} voci')
        wt = testi(lingua, sorted(set(titoli.values())))
        for i, t in titoli.items():
            campo = valore_campo(wt.get(t, ''), lingua)
            if campo:
                letti[i][lingua] = colori_da_testo(campo)
    ok, rev = {}, []
    for i in ids:
        buoni = {l: c for l, (c, ign) in letti[i].items() if c and not ign and len(c) <= 4}
        if not buoni:
            if letti[i]:
                rev.append(f'{i} {nomi[i]}: non riconosciuto -> {letti[i]}')
            continue
        insiemi = {frozenset(c) for c in buoni.values()}
        if len(insiemi) > 1:
            rev.append(f'{i} {nomi[i]}: lingue in disaccordo -> {buoni}')
            continue
        prima = next(l for l in LINGUE if l in buoni)
        ok[i] = buoni[prima]
    json.dump(dict(sorted(ok.items())), open(uscita, 'w', encoding='utf-8'), indent=0, ensure_ascii=False)
    open(uscita.replace('.json', '-revisione.txt'), 'w', encoding='utf-8').write('\n'.join(rev))
    print(f'Trovati {len(ok)} club su {len(ids)} ({len(rev)} da rivedere). Salvato {uscita}')
    for i, c in list(ok.items())[:40]:
        print('  ', nomi[i], c)


def selftest():
    assert colori_da_testo('[[Rosso]] e [[bianco]]')[0] == ['red', 'white']
    assert colori_da_testo('Rot-Weiß')[0] == ['red', 'white']
    assert colori_da_testo('Weiß-Blau-Schwarz{{ref}}')[0] == ['white', 'blue', 'black']
    assert colori_da_testo('Bleu ciel et blanc')[0] == ['sky blue', 'white']
    assert colori_da_testo('Rojo, blanco y azul marino')[0] == ['red', 'white', 'navy blue']
    assert colori_da_testo('Giallorosso')[0] == ['yellow', 'red']
    assert colori_da_testo('Biancoazzurro')[0] == ['white', 'sky blue']
    assert colori_da_testo('rosso e fucsia') == (['red'], ['fucsia'])
    assert colori_da_testo('Verde<ref>x</ref>')[0] == ['green']
    wt = '{{Football club\n| nome = X\n| colori = [[Rosso]] [[Bianco]]\n| stadio = Y\n}}'
    assert valore_campo(wt, 'it') == '[[Rosso]] [[Bianco]]'
    assert valore_campo('| Vereinsfarben = Grün-Weiß\n| Stadion = Z', 'de') == 'Grün-Weiß'
    assert valore_campo('| colori =\n| stadio = Y', 'it') is None
    print('ok')


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('file', nargs='?')
    ap.add_argument('--out', default='colori-wikipedia.json')
    ap.add_argument('--selftest', action='store_true')
    a = ap.parse_args()
    if a.selftest:
        selftest()
    elif a.file:
        main(a.file, a.out)
    else:
        ap.error('serve il file club-stadi.json (oppure --selftest)')
