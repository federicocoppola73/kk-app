#!/usr/bin/env python3
"""Copia nell'app i dati di kk-data, cosi' alla prima installazione sono gia' presenti (poi l'app li aggiorna da sola).

Uso (dalla cartella del progetto kk-app, dopo aver aggiornato kk-data):
    python tools/dati/incorpora_dati.py ../kk-data/generated

Copia in assets/data/<cartella>/ il manifest e i file elencati nel manifest di ogni cartella, e riscrive
src/data/bundledData.ts. Da rifare prima di ogni build di rilascio (o quando i dati cambiano molto).
"""
import hashlib, json, os, shutil, sys

CARTELLE = ['wikidata-players', 'wikidata-coaches', 'wikidata-clubs', 'wikidata-competitions']


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    sorgente = os.path.abspath(sys.argv[1])
    radice = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
    dest = os.path.join(radice, 'assets', 'data')
    shutil.rmtree(dest, ignore_errors=True)
    righe = []
    for cartella in CARTELLE:
        da = os.path.join(sorgente, cartella)
        manifest = json.load(open(os.path.join(da, 'manifest.json'), encoding='utf-8'))
        a = os.path.join(dest, cartella)
        os.makedirs(a)
        shutil.copy(os.path.join(da, 'manifest.json'), a)
        file_ = []
        for f in manifest['file']:
            origine = os.path.join(da, f['nome'])
            dati = open(origine, 'rb').read()
            assert hashlib.sha256(dati).hexdigest() == f['sha256'], f"{cartella}/{f['nome']}: impronta diversa dal manifest"
            shutil.copy(origine, a)
            file_.append(f['nome'])
        elenco = ',\n'.join(f"      '{n}': () => require('../../assets/data/{cartella}/{n}')" for n in file_)
        righe.append(f"  '{cartella}': {{\n    manifest: require('../../assets/data/{cartella}/manifest.json') as DataManifest,\n    files: {{\n{elenco},\n    }},\n  }}")
        print(f"{cartella}: versione {manifest['versione']} ({manifest.get('creato')}), {len(file_)} file")
    testo = ("// File generato da tools/dati/incorpora_dati.py: non modificarlo a mano.\n"
             "import type { DataManifest } from '../services/downloadedData';\n\n"
             "/** Dati inclusi nell'app per il primo avvio (caricati solo quando servono). */\n"
             "export type BundledSet = { manifest: DataManifest; files: Record<string, () => unknown> };\n\n"
             "export const BUNDLED: Record<string, BundledSet> = {\n" + ',\n'.join(righe) + ',\n};\n')
    open(os.path.join(radice, 'src', 'data', 'bundledData.ts'), 'w', encoding='utf-8').write(testo)
    totale = sum(os.path.getsize(os.path.join(p, n)) for p, _, ns in os.walk(dest) for n in ns)
    print(f'Totale: {totale / 1e6:.1f} MB in assets/data')


if __name__ == '__main__':
    main()
