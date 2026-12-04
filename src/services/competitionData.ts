/**
 * Competizioni (tornei per nazionali) del database Wikidata/Wikipedia (kk-data/generated/wikidata-competitions),
 * scaricate on demand come club e stadi. Servono al quiz Competizioni.
 */
import { createDownloadedStore } from './downloadedData';
import { expandCompetitions, type CompetitionFile, type CompetitionItem } from '../utils/competitionFormat';

export type CompetitionData = {
  version: string;
  file: CompetitionFile;
  items: CompetitionItem[];
};

const store = createDownloadedStore<CompetitionData>({
  folder: 'wikidata-competitions',
  build: async (read, manifest) => {
    const file = await read<CompetitionFile>('competizioni.json');
    if (!file || !Array.isArray(file.edizioni) || !file.squadre) return null;
    return { version: manifest.versione, file, items: expandCompetitions(file) };
  },
});

export const syncCompetitionData = () => store.sync();
export const loadCompetitionData = () => store.load();
export const getCompetitionData = () => store.get();
export const prepareCompetitionData = () => store.prepare();

/** Carica e, se serve, aggiorna i dati. */
export async function refreshCompetitionData(): Promise<void> {
  await store.load();
  if ((await store.sync()) === 'aggiornato') await store.load();
}
