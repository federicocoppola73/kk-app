/**
 * Database dei giocatori e degli allenatori generato da Wikidata, scaricato on demand dal repository kk-data e conservato
 * sul telefono (come le audioguide delle citta'). Si riscarica solo quando cambia la `versione` del manifest.
 * Il download e' in `downloadedData.ts` (comune anche a club e stadi, `clubData.ts`).
 */
import { createDownloadedStore, type SyncResult } from './downloadedData';
import { expandPlayers, toPathEntry, type ClubTable, type CompactPlayer, type FootballPlayer, type PathEntry } from '../utils/footballFormat';
import { findClubItem, prepareClubData, refreshClubData } from './clubData';
import type { ClubItem, StadiumItem } from '../utils/clubFormat';

export { FOOTBALL_DATA_ROOT_URL } from './downloadedData';
export type FootballData = { version: string; source: string; players: FootballPlayer[]; byId: Map<string, FootballPlayer> };
export type { SyncResult };

/** Un tipo di dati: i giocatori e gli allenatori hanno cartelle e file separati ma lo stesso formato. */
type DatasetConfig = { folder: string; files: string; idPrefix: string };

function createDataset(config: DatasetConfig) {
  const store = createDownloadedStore<FootballData>({
    folder: config.folder,
    build: async (read, manifest) => {
      const clubs = await read<ClubTable>('club.json');
      const base = await read<CompactPlayer[]>(`${config.files}-base.json`);
      if (!clubs || !base) return null;
      const experts = (await read<CompactPlayer[]>(`${config.files}-esperti.json`)) ?? [];
      const players = expandPlayers([...base, ...experts], clubs, new Date().getFullYear());
      return { version: manifest.versione, source: manifest.fonte, players, byId: new Map(players.map((p) => [p.id, p])) };
    },
  });
  return {
    ...store,
    idPrefix: config.idPrefix,
    find(id: string): PathEntry | undefined {
      const player = id.startsWith(config.idPrefix) ? store.get()?.byId.get(id.slice(config.idPrefix.length)) : undefined;
      return player ? toPathEntry(player, config.idPrefix) : undefined;
    },
  };
}

const playersSet = createDataset({ folder: 'wikidata-players', files: 'giocatori', idPrefix: 'wd-' });
const coachesSet = createDataset({ folder: 'wikidata-coaches', files: 'allenatori', idPrefix: 'wc-' });

export const syncFootballData = () => playersSet.sync();
export const loadFootballData = () => playersSet.load();
export const getFootballData = () => playersSet.get();
export const syncCoachData = () => coachesSet.sync();
export const loadCoachData = () => coachesSet.load();
export const getCoachData = () => coachesSet.get();
export const PLAYER_ID_PREFIX = playersSet.idPrefix;
export const COACH_ID_PREFIX = coachesSet.idPrefix;

/** Un giocatore o un allenatore del database nel formato del quiz Career Path, dal suo codice (`wd-Q615`, `wc-Q123`). */
export function findPathEntry(id: string): PathEntry | undefined {
  return playersSet.find(id) ?? coachesSet.find(id);
}

/** Qualunque elemento di un round di duello dal suo codice: giocatore, allenatore, club o stadio. */
export function findRoundItem(id: string): PathEntry | ClubItem | StadiumItem | undefined {
  return findPathEntry(id) ?? findClubItem(id);
}

/** Carica e aggiorna tutti i dati (giocatori, allenatori, club e stadi), per i duelli. */
export async function refreshAllFootballData(): Promise<void> {
  await Promise.all([playersSet.load(), coachesSet.load(), refreshClubData()]);
  const results = await Promise.all([playersSet.sync(), coachesSet.sync()]);
  if (results.includes('aggiornato')) await Promise.all([playersSet.load(), coachesSet.load()]);
}

/** All'avvio dell'app: aggiorna se serve e poi carica in memoria. Non blocca l'interfaccia. */
export function prepareFootballData(): void {
  playersSet.prepare();
  coachesSet.prepare();
  prepareClubData();
}
