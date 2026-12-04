/**
 * Competizioni (tornei per nazionali) del database Wikidata/Wikipedia (kk-data/generated/wikidata-competitions),
 * scaricate on demand come club e stadi. Servono al quiz Competizioni.
 */
import { createDownloadedStore } from './downloadedData';
import { COMPETITION_ID_SEP, expandCompetitions, type CompactEdition, type CompetitionFile, type CompetitionItem } from '../utils/competitionFormat';

export type CompetitionData = {
  version: string;
  file: CompetitionFile;
  items: CompetitionItem[];
  byId: Map<string, CompetitionItem>;
  editions: Map<string, CompactEdition>;
};

const store = createDownloadedStore<CompetitionData>({
  folder: 'wikidata-competitions',
  build: async (read, manifest) => {
    const file = await read<CompetitionFile>('competizioni.json');
    if (!file || !Array.isArray(file.edizioni) || !file.squadre) return null;
    const items = expandCompetitions(file);
    return { version: manifest.versione, file, items, byId: new Map(items.map((item) => [item.id, item])), editions: new Map(file.edizioni.map((e) => [e.i, e])) };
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

/**
 * Una domanda o una risposta di un round di duello dal suo codice ("<edizione>|<squadra>").
 * Le domande sono elementi veri del gruppo; una risposta sbagliata e' una squadra che in quell'edizione non c'era,
 * quindi si ricostruisce con l'edizione e la squadra (piazzamento e punti non servono).
 */
export function findCompetitionRef(id: string): CompetitionItem | undefined {
  const data = store.get();
  if (!data) return undefined;
  const known = data.byId.get(id);
  if (known) return known;
  const at = id.indexOf(COMPETITION_ID_SEP);
  if (at < 0) return undefined;
  const edition = data.editions.get(id.slice(0, at));
  const team = id.slice(at + 1);
  return edition && data.file.squadre[team] ? { id, edition, team, outcome: '', tier: 0, points: 0 } : undefined;
}
