/**
 * Periodi dei tornei. Gli ID sono gli stessi dell'app: weekend_<sabato> e week_<lunedì> (AAAA-MM-GG).
 * Le date si calcolano sul fuso di Roma, non su quello (UTC) del server.
 */
/** XP per i primi tre: weekend 100/50/20, settimana 250/125/50 (tenere allineato con src/services/tournaments.ts). */
export const PRIZES_XP = { weekend: [100, 50, 20], week: [250, 125, 50] } as const;
export const prizesFor = (periodId: string): readonly number[] => (periodId.startsWith('week_') ? PRIZES_XP.week : PRIZES_XP.weekend);
export const TIME_ZONE = 'Europe/Rome';

const pad = (n: number) => String(n).padStart(2, '0');

/** Data (anno, mese, giorno) di un istante nel fuso di Roma. */
export function romeDate(now: Date): { y: number; m: number; d: number } {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return { y: get('year'), m: get('month'), d: get('day') };
}

const keyOf = (utc: Date) => `${utc.getUTCFullYear()}-${pad(utc.getUTCMonth() + 1)}-${pad(utc.getUTCDate())}`;
const addDays = (utc: Date, n: number) => new Date(utc.getTime() + n * 86400000);

/** ID dei due tornei appena conclusi, da usare il lunedì (o in un giorno qualsiasi: sono sempre gli ultimi chiusi). */
export function lastFinishedPeriods(now: Date): { weekId: string; weekendId: string } {
  const { y, m, d } = romeDate(now);
  const today = new Date(Date.UTC(y, m - 1, d));
  const dow = (today.getUTCDay() + 6) % 7; // lunedì = 0
  const thisMonday = addDays(today, -dow);
  return {
    weekId: `week_${keyOf(addDays(thisMonday, -7))}`,
    weekendId: `weekend_${keyOf(addDays(thisMonday, -2))}`,
  };
}

/** Classifica finale: più punti prima, a parità chi ci è arrivato prima (updatedAt minore), poi uid per avere un ordine fisso. */
export type RankedEntry = { uid: string; score: number; updatedMs: number };
export function topThree(entries: RankedEntry[], prizes: readonly number[] = PRIZES_XP.weekend): Array<RankedEntry & { place: number; xp: number }> {
  return entries
    .filter((e) => e.score > 0)
    .sort((a, b) => b.score - a.score || a.updatedMs - b.updatedMs || a.uid.localeCompare(b.uid))
    .slice(0, prizes.length)
    .map((e, i) => ({ ...e, place: i + 1, xp: prizes[i] }));
}
