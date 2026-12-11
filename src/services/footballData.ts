/**
 * Database dei giocatori e degli allenatori generato da Wikidata, scaricato on demand dal repository kk-data e conservato
 * sul telefono (come le audioguide delle citta'). Si riscarica solo quando cambia la `versione` del manifest.
 * Il download e' in `downloadedData.ts` (comune anche a club e stadi, `clubData.ts`).
 */
import { createDownloadedStore, type SyncResult } from './downloadedData';
import { expandPlayers, toPathEntry, type ClubTable, type CompactPlayer, type FootballPlayer, type PathEntry } from '../utils/footballFormat';
import { findClubItem, prepareClubData, refreshClubData } from './clubData';
import { findCompetitionRef, prepareCompetitionData, refreshCompetitionData } from './competitionData';
import { COMPETITION_ID_SEP, type CompetitionItem } from '../utils/competitionFormat';
import type { ClubItem, StadiumItem } from '../utils/clubFormat';
import { expandBio, PLAYER_ID_MIN_POOL, toPlayerIdItem, type CompactBio, type PlayerBio, type PlayerIdItem } from '../utils/playerIdFormat';

export { FOOTBALL_DATA_ROOT_URL } from './downloadedData';
export type FootballData = { version: string; source: string; players: FootballPlayer[]; byId: Map<string, FootballPlayer>; bio: Map<string, PlayerBio> };
export type { SyncResult };

/** Un tipo di dati: i giocatori e gli allenatori hanno cartelle e file separati ma lo stesso formato. */
type DatasetConfig = { folder: string; files: string; idPrefix: string; /** Legge anche bio.json (luogo di nascita, altezza, premi): solo i giocatori. */ bio?: boolean };

function createDataset(config: DatasetConfig) {
  const store = createDownloadedStore<FootballData>({
    folder: config.folder,
    build: async (read, manifest) => {
      const clubs = await read<ClubTable>('club.json');
      const base = await read<CompactPlayer[]>(`${config.files}-base.json`);
      if (!clubs || !base) return null;
      const experts = (await read<CompactPlayer[]>(`${config.files}-esperti.json`)) ?? [];
      const players = expandPlayers([...base, ...experts], clubs, new Date().getFullYear());
      const compactBio = config.bio ? await read<Record<string, CompactBio>>('bio.json') : null;
      const bio = new Map<string, PlayerBio>(Object.entries(compactBio ?? {}).map(([id, b]) => [id, expandBio(b)]));
      return { version: manifest.versione, source: manifest.fonte, players, byId: new Map(players.map((p) => [p.id, p])), bio };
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

const playersSet = createDataset({ folder: 'wikidata-players', files: 'giocatori', idPrefix: 'wd-', bio: true });
const coachesSet = createDataset({ folder: 'wikidata-coaches', files: 'allenatori', idPrefix: 'wc-' });

export const syncFootballData = () => playersSet.sync();
export const loadFootballData = () => playersSet.load();
export const getFootballData = () => playersSet.get();
export const syncCoachData = () => coachesSet.sync();
export const loadCoachData = () => coachesSet.load();
export const getCoachData = () => coachesSet.get();
export const PLAYER_ID_PREFIX = playersSet.idPrefix;
export const COACH_ID_PREFIX = coachesSet.idPrefix;

type PlayerIdPool = { version: string; items: PlayerIdItem[]; byId: Map<string, PlayerIdItem> };
let playerIdPool: PlayerIdPool | null = null;

/** I giocatori che si possono usare in Player ID (con tutti e 5 gli indizi), calcolati una volta per versione dei dati. */
function getPlayerIdPoolData(): PlayerIdPool | null {
  const data = playersSet.get();
  if (!data) return null;
  if (playerIdPool?.version !== data.version) {
    const year = new Date().getFullYear();
    const items = data.players.flatMap((p) => { const item = toPlayerIdItem(p, data.bio.get(p.id), year); return item ? [item] : []; });
    playerIdPool = { version: data.version, items, byId: new Map(items.map((i) => [i.id, i])) };
  }
  return playerIdPool;
}

/** Il gruppo di giocatori di Player ID dai dati scaricati; null se non ci sono ancora o sono troppo pochi. */
export function getPlayerIdPool(): PlayerIdItem[] | null {
  const pool = getPlayerIdPoolData();
  return pool && pool.items.length >= PLAYER_ID_MIN_POOL ? pool.items : null;
}

/** Un giocatore di Player ID dal suo codice (`wd-Q615`), per ricostruire le domande di un duello. */
export function findPlayerIdItem(id: string): PlayerIdItem | undefined {
  return getPlayerIdPoolData()?.byId.get(id);
}

/** Un giocatore o un allenatore del database nel formato del quiz Career Path, dal suo codice (`wd-Q615`, `wc-Q123`). */
export function findPathEntry(id: string): PathEntry | undefined {
  return playersSet.find(id) ?? coachesSet.find(id);
}

/** Qualunque elemento di un round di duello dal suo codice: giocatore, allenatore, club o stadio. */
export function findRoundItem(id: string): PathEntry | ClubItem | StadiumItem | CompetitionItem | undefined {
  if (id.includes(COMPETITION_ID_SEP)) return findCompetitionRef(id);
  return findPathEntry(id) ?? findClubItem(id);
}

/** Carica e aggiorna tutti i dati (giocatori, allenatori, club e stadi), per i duelli. */
export async function refreshAllFootballData(): Promise<void> {
  await Promise.all([playersSet.load(), coachesSet.load(), refreshClubData(), refreshCompetitionData()]);
  const results = await Promise.all([playersSet.sync(), coachesSet.sync()]);
  if (results.includes('aggiornato')) await Promise.all([playersSet.load(), coachesSet.load()]);
}

/** All'avvio dell'app: aggiorna se serve e poi carica in memoria. Non blocca l'interfaccia. */
export function prepareFootballData(): void {
  playersSet.prepare();
  coachesSet.prepare();
  prepareClubData();
  prepareCompetitionData();
}
