// File generato da tools/dati/incorpora_dati.py: non modificarlo a mano.
import type { DataManifest } from '../services/downloadedData';

/** Dati inclusi nell'app per il primo avvio (caricati solo quando servono). */
export type BundledSet = { manifest: DataManifest; files: Record<string, () => unknown> };

export const BUNDLED: Record<string, BundledSet> = {
  'wikidata-players': {
    manifest: require('../../assets/data/wikidata-players/manifest.json') as DataManifest,
    files: {
      'club.json': () => require('../../assets/data/wikidata-players/club.json'),
      'giocatori-base.json': () => require('../../assets/data/wikidata-players/giocatori-base.json'),
      'giocatori-esperti.json': () => require('../../assets/data/wikidata-players/giocatori-esperti.json'),
      'bio.json': () => require('../../assets/data/wikidata-players/bio.json'),
    },
  },
  'wikidata-coaches': {
    manifest: require('../../assets/data/wikidata-coaches/manifest.json') as DataManifest,
    files: {
      'club.json': () => require('../../assets/data/wikidata-coaches/club.json'),
      'allenatori-base.json': () => require('../../assets/data/wikidata-coaches/allenatori-base.json'),
      'allenatori-esperti.json': () => require('../../assets/data/wikidata-coaches/allenatori-esperti.json'),
    },
  },
  'wikidata-clubs': {
    manifest: require('../../assets/data/wikidata-clubs/manifest.json') as DataManifest,
    files: {
      'clubs.json': () => require('../../assets/data/wikidata-clubs/clubs.json'),
      'stadi.json': () => require('../../assets/data/wikidata-clubs/stadi.json'),
    },
  },
  'wikidata-competitions': {
    manifest: require('../../assets/data/wikidata-competitions/manifest.json') as DataManifest,
    files: {
      'competizioni.json': () => require('../../assets/data/wikidata-competitions/competizioni.json'),
    },
  },
};
