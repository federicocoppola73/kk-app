/**
 * Club e stadi del database Wikidata (kk-data/generated/wikidata-clubs), scaricati on demand come i giocatori.
 * Servono ai quiz Club ID e Stadium ID e ai duelli su questi due giochi.
 */
import { createDownloadedStore } from './downloadedData';
import {
  CLUB_ID_PREFIX, STADIUM_ID_PREFIX, expandClubs, expandStadiums,
  type ClubItem, type CompactClub, type CompactStadium, type StadiumItem,
} from '../utils/clubFormat';

export type ClubData = {
  version: string;
  clubs: ClubItem[];
  stadiums: StadiumItem[];
  byId: Map<string, ClubItem | StadiumItem>;
};

const store = createDownloadedStore<ClubData>({
  folder: 'wikidata-clubs',
  build: async (read, manifest) => {
    const clubFile = await read<CompactClub[]>('clubs.json');
    const stadiumFile = await read<CompactStadium[]>('stadi.json');
    if (!clubFile || !stadiumFile) return null;
    const clubs = expandClubs(clubFile);
    const stadiums = expandStadiums(stadiumFile);
    const byId = new Map<string, ClubItem | StadiumItem>();
    clubs.forEach((c) => byId.set(c.id, c));
    stadiums.forEach((s) => byId.set(s.id, s));
    return { version: manifest.versione, clubs, stadiums, byId };
  },
});

export const syncClubData = () => store.sync();
export const loadClubData = () => store.load();
export const getClubData = () => store.get();
export const prepareClubData = () => store.prepare();

/** Carica e, se serve, aggiorna i dati (per i duelli). */
export async function refreshClubData(): Promise<void> {
  await store.load();
  if ((await store.sync()) === 'aggiornato') await store.load();
}

/** Un club o uno stadio dal suo codice (`wk-Q...`, `ws-Q...`). */
export function findClubItem(id: string): ClubItem | StadiumItem | undefined {
  if (!id.startsWith(CLUB_ID_PREFIX) && !id.startsWith(STADIUM_ID_PREFIX)) return undefined;
  return store.get()?.byId.get(id);
}
