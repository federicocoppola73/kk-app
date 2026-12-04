#!/usr/bin/env python3
"""Cerca anno di apertura e capienza degli stadi a cui mancano su Wikidata, leggendo l'infobox delle voci Wikipedia
(tedesco, italiano, francese, spagnolo, portoghese, inglese, olandese, polacco).

Uso:
    python stadi_wikipedia.py club-stadi.json --clubs ../../../kk-data/generated/wikidata-clubs/clubs.json --out stadi-wikipedia.json
    python stadi_wikipedia.py --selftest

Guarda solo gli stadi dove gioca almeno un club gia' pubblicato (--clubs) e a cui manca l'anno o la capienza.
Scrive stadi-wikipedia.json { idStadio: {"aperto": 1990, "capienza": 24000} } (solo i campi trovati) e stadi-wikipedia-revisione.txt.

Regole prudenti: l'anno deve essere uguale in tutte le lingue che lo indicano; la capienza puo' differire fino al 15% (si tiene il valore
della lingua piu' in alto nell'elenco). I fatti non sono protetti da copyright; il testo delle voci e' CC BY-SA e qui si usa solo per leggerli.
"""
import argparse, json, re, sys, unicodedata

from colori_wikipedia import LINGUE, chiama, pulisci_wiki, sitelinks, testi  # noqa: E402

CAMPI = {
    'de': {'aperto': ['eroffnung', 'eroeffnung', 'baubeginn_eroffnung'], 'capienza': ['kapazitat', 'kapazitaet', 'plaetze']},
    'it': {'aperto': ['inaugurazione', 'apertura', 'inaugurato'], 'capienza': ['capienza']},
    'fr': {'aperto': ['ouverture', 'inauguration', 'date d\'ouverture'], 'capienza': ['capacite']},
    'es': {'aperto': ['inauguracion', 'apertura'], 'capienza': ['capacidad']},
    'pt': {'aperto': ['inauguracao', 'abertura'], 'capienza': ['capacidade']},
    'en': {'aperto': ['opened', 'built', 'opening'], 'capienza': ['capacity']},
    'nl': {'aperto': ['geopend', 'opening', 'ingebruikname'], 'capienza': ['capaciteit']},
    'pl': {'aperto': ['otwarcie', 'rok otwarcia', 'data otwarcia'], 'capienza': ['pojemnosc']},
}


def norm(s):
    s = ''.join(c for c in unicodedata.normalize('NFKD', s.strip().lower()) if not unicodedata.combining(c))
    return s.replace('ß', 'ss').replace('ł', 'l').replace('_', ' ').strip()


def campi_infobox(wikitext):
    """{nome normalizzato: testo} dei parametri `| nome = valore` (anche su piu' righe)."""
    out = {}
    for pezzo in re.split(r'\n\s*\|', wikitext):
        m = re.match(r'\s*([^=\n{}|]{1,40}?)\s*=\s*(.*)$', pezzo, flags=re.S)
        if m:
            out.setdefault(norm(m.group(1)), m.group(2))
    return out


def semplifica(v):
    v = re.sub(r'\{\{\s*(?:formatnum|fmtn|nowrap|nobr)\s*[:|]\s*([^{}|]*)[^{}]*\}\}', r'\1', v, flags=re.I)
    return pulisci_wiki(v)


def anno(valore):
    for m in re.finditer(r'(?<!\d)(1[89]\d\d|20[0-2]\d)(?!\d)', semplifica(valore)):
        return int(m.group(1))
    return None


def capienza(valore):
    t = semplifica(valore)
    for m in re.finditer(r'\d{1,3}(?:[.,\s  ]\d{3})+|\d{3,6}', t):
        n = int(re.sub(r'\D', '', m.group(0)))
        if 1800 <= n <= 2030 and not re.search(r'[.,\s\u00a0\u202f]', m.group(0)):
            return None   # sembra un anno, non una capienza
        if 500 <= n <= 200000:
            return n
        return None   # il primo numero non e' plausibile: meglio niente che un numero preso dal posto sbagliato
    return None


def da_wikitext(wikitext, lingua):
    campi = campi_infobox(wikitext)
    out = {}
    for chiave, nomi in CAMPI[lingua].items():
        for nome in nomi:
            if nome in campi and campi[nome].strip():
                v = (anno if chiave == 'aperto' else capienza)(campi[nome])
                if v:
                    out[chiave] = v
                    break
    return out


def unisci(per_lingua):
    """{lingua: {aperto, capienza}} -> (risultato, motivo_scarto)."""
    res, scarti = {}, []
    anni = {l: v['aperto'] for l, v in per_lingua.items() if 'aperto' in v}
    if anni:
        if len(set(anni.values())) == 1:
            res['aperto'] = next(iter(anni.values()))
        else:
            scarti.append(f'anni in disaccordo {anni}')
    cap = {l: v['capienza'] for l, v in per_lingua.items() if 'capienza' in v}
    if cap:
        base = cap[next(l for l in LINGUE if l in cap)]
        if all(abs(c - base) <= 0.15 * base for c in cap.values()):
            res['capienza'] = base
        else:
            scarti.append(f'capienze in disaccordo {cap}')
    return res, scarti


def main(percorso, clubs, uscita):
    dati = json.load(open(percorso, encoding='utf-8'))
    ids_club = {c['i'] for c in json.load(open(clubs, encoding='utf-8'))} if clubs else None
    cand = [s for s in dati['stadi'] if (not s.get('aperto') or not s.get('capienza')) and (ids_club is None or any(i in ids_club for i in s['club']))]
    ids = [s['id'] for s in cand]
    nomi = {s['id']: s['nome'] for s in cand}
    print(f'{len(ids)} stadi con anno o capienza mancante; cerco le voci Wikipedia...')
    sl = sitelinks(ids)
    letti = {i: {} for i in ids}
    for lingua in LINGUE:
        titoli = {i: sl[i][lingua] for i in ids if i in sl and lingua in sl[i]}
        if not titoli:
            continue
        print(f'  {lingua}: {len(titoli)} voci')
        wt = testi(lingua, sorted(set(titoli.values())))
        for i, t in titoli.items():
            r = da_wikitext(wt.get(t, ''), lingua)
            if r:
                letti[i][lingua] = r
    ok, rev = {}, []
    for s in cand:
        i = s['id']
        res, scarti = unisci(letti[i])
        # si prendono solo i campi che mancavano su Wikidata
        nuovo = {k: v for k, v in res.items() if not s.get({'aperto': 'aperto', 'capienza': 'capienza'}[k])}
        if nuovo:
            ok[i] = nuovo
        if scarti:
            rev.append(f'{i} {nomi[i]}: ' + '; '.join(scarti))
        elif not nuovo:
            rev.append(f'{i} {nomi[i]}: niente di utilizzabile ({letti[i] or "nessuna voce con infobox"})')
    json.dump(dict(sorted(ok.items())), open(uscita, 'w', encoding='utf-8'), indent=0, ensure_ascii=False)
    open(uscita.replace('.json', '-revisione.txt'), 'w', encoding='utf-8').write('\n'.join(rev))
    completi = sum(1 for s in cand if (s.get('aperto') or ok.get(s['id'], {}).get('aperto')) and (s.get('capienza') or ok.get(s['id'], {}).get('capienza')))
    print(f'Trovati dati per {len(ok)} stadi; {completi} su {len(cand)} ora avrebbero anno e capienza. Salvato {uscita}')


def selftest():
    wt = '{{Infobox stadio\n| nome = X\n| Eröffnung = [[12. Mai]] [[1990]]<ref>a</ref>\n| Kapazität = 24.000 Plätze\n}}'
    assert da_wikitext(wt, 'de') == {'aperto': 1990, 'capienza': 24000}, da_wikitext(wt, 'de')
    wt = '{{Stadio\n| capienza = {{formatnum:38 500}} posti\n| inaugurazione = 1927\n'
    assert da_wikitext(wt, 'it') == {'aperto': 1927, 'capienza': 38500}, da_wikitext(wt, 'it')
    assert capienza('1927') is None and capienza('1.927') == 1927 and capienza('12 posti') is None and capienza('circa 52,000') == 52000 and anno('maggio 1965') == 1965
    assert unisci({'de': {'aperto': 1990, 'capienza': 24000}, 'it': {'aperto': 1990, 'capienza': 25000}}) == ({'aperto': 1990, 'capienza': 24000}, [])
    assert unisci({'de': {'aperto': 1990}, 'it': {'aperto': 1991}})[0] == {}
    assert unisci({'de': {'capienza': 20000}, 'fr': {'capienza': 30000}})[0] == {}
    print('ok')


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('file', nargs='?')
    ap.add_argument('--clubs')
    ap.add_argument('--out', default='stadi-wikipedia.json')
    ap.add_argument('--selftest', action='store_true')
    a = ap.parse_args()
    if a.selftest:
        selftest()
    elif a.file:
        main(a.file, a.clubs, a.out)
    else:
        ap.error('serve il file club-stadi.json (oppure --selftest)')
