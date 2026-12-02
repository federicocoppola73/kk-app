import { collection, doc, getCountFromServer, limit, onSnapshot, orderBy, query, where, type DocumentData, type DocumentReference, type Transaction } from 'firebase/firestore';
import { auth, db } from './firebase';
import { todayKey } from './dailyChallenge';

/**
 * Tournaments, scored in quiz points:
 *  - weekend (Saturday + Sunday): every point scored counts;
 *  - week (Monday-Sunday): for each day only the best 5 rounds count.
 * Each period has a fixed ID (weekend_<Saturday> / week_<Monday>) and one entry per player:
 * tournaments/{periodId}/entries/{uid}. The entry is updated in the same transaction that saves the round.
 * Client-written scores are fine for a live leaderboard; before paying the prizes, recompute them
 * from users/{uid}/results in a Cloud Function.
 */
export type TournamentKind = 'weekend' | 'week';

/** XP for the first three places of each tournament, paid at the end of the period by the server (keep in sync with functions/src/periods.ts). */
export const TOURNAMENT_PRIZES_XP: Record<TournamentKind, number[]> = { weekend: [100, 50, 20], week: [250, 125, 50] };
export const BEST_ROUNDS_PER_DAY = 5;
export const LEADERBOARD_SIZE = 20;

export type TournamentPeriod = { id: string; kind: TournamentKind; start: Date; end: Date; active: boolean };

const pad = (n: number) => String(n).padStart(2, '0');
const key = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

/**
 * The period shown for each kind. For the weekend it is the current one on Saturday/Sunday,
 * otherwise the one that just ended (the next one starts on `end + 5 days`).
 */
export function getPeriod(kind: TournamentKind, now: Date = new Date()): TournamentPeriod {
  const dow = (now.getDay() + 6) % 7; // Monday = 0
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (kind === 'week') {
    const start = addDays(today, -dow);
    return { id: `week_${key(start)}`, kind, start, end: addDays(start, 7), active: true };
  }
  const start = addDays(today, dow >= 5 ? -(dow - 5) : -(dow + 2));
  const end = addDays(start, 2);
  return { id: `weekend_${key(start)}`, kind, start, end, active: now.getTime() < end.getTime() };
}

/** Start of the next weekend tournament. */
export function nextWeekendStart(now: Date = new Date()): Date {
  return addDays(getPeriod('weekend', now).start, 7);
}

export type TournamentEntry = { uid: string; nickname: string; countryCode: string | null; score: number; rounds: number };

function readEntry(id: string, data: DocumentData): TournamentEntry {
  return {
    uid: id,
    nickname: typeof data.nickname === 'string' ? data.nickname : 'Player',
    countryCode: typeof data.countryCode === 'string' ? data.countryCode : null,
    score: typeof data.score === 'number' ? data.score : 0,
    rounds: typeof data.rounds === 'number' ? data.rounds : 0,
  };
}

const entriesOf = (periodId: string) => collection(db, 'tournaments', periodId, 'entries');

export function subscribeTournamentTop(periodId: string, onValue: (entries: TournamentEntry[]) => void, onError?: (error: Error) => void) {
  return onSnapshot(query(entriesOf(periodId), orderBy('score', 'desc'), limit(LEADERBOARD_SIZE)),
    (snapshot) => onValue(snapshot.docs.map((item) => readEntry(item.id, item.data()))), onError);
}

export function subscribeMyEntry(periodId: string, uid: string, onValue: (entry: TournamentEntry | null) => void, onError?: (error: Error) => void) {
  return onSnapshot(doc(db, 'tournaments', periodId, 'entries', uid),
    (snapshot) => onValue(snapshot.exists() ? readEntry(snapshot.id, snapshot.data()) : null), onError);
}

/** Players with a higher score: your rank is this plus one. */
export async function countAhead(periodId: string, score: number): Promise<number> {
  const snapshot = await getCountFromServer(query(entriesOf(periodId), where('score', '>', score)));
  return snapshot.data().count;
}

// ---------------------------------------------------------------------------
// Updating the scores when a round is saved (used inside the quiz-result transaction).
// ---------------------------------------------------------------------------
type Slot = { kind: TournamentKind; ref: DocumentReference; data: DocumentData | null };
export type RoundTournamentState = Slot[];

/** Reads the entries to update. Call before any write of the transaction. */
export async function readTournamentSlots(transaction: Transaction, uid: string, now: Date = new Date()): Promise<RoundTournamentState> {
  // Only registered accounts (email linked) take part; guests can watch but are not ranked.
  const user = auth.currentUser;
  if (!user || user.uid !== uid || user.isAnonymous) return [];
  // The rules look at the email in the sign-in token, which can lag behind right after linking an email:
  // in that case skip the tournament for this round instead of making the whole save fail.
  const token = await user.getIdTokenResult();
  if (typeof token.claims.email !== 'string') return [];
  const kinds: TournamentKind[] = ['week'];
  if (getPeriod('weekend', now).active) kinds.push('weekend');
  return Promise.all(kinds.map(async (kind) => {
    const ref = doc(db, 'tournaments', getPeriod(kind, now).id, 'entries', uid);
    const snapshot = await transaction.get(ref);
    return { kind, ref, data: snapshot.exists() ? snapshot.data() : null };
  }));
}

/** Pure scoring of one round on top of the existing entry data. */
export function scoreRound(kind: TournamentKind, data: DocumentData | null, points: number, day: string) {
  const rounds = (typeof data?.rounds === 'number' ? data.rounds : 0) + 1;
  if (kind === 'weekend') {
    return { score: (typeof data?.score === 'number' ? data.score : 0) + points, rounds };
  }
  const days: Record<string, number[]> = {};
  Object.entries((data?.days ?? {}) as Record<string, unknown>).forEach(([d, list]) => {
    if (Array.isArray(list)) days[d] = list.filter((n): n is number => typeof n === 'number');
  });
  days[day] = [...(days[day] ?? []), points].sort((a, b) => b - a).slice(0, BEST_ROUNDS_PER_DAY);
  const score = Object.values(days).reduce((sum, list) => sum + list.reduce((a, b) => a + b, 0), 0);
  return { score, rounds, days };
}

export function writeTournamentSlots(transaction: Transaction, slots: RoundTournamentState, player: { uid: string; nickname: string; countryCode: string | null }, points: number, serverTimestamp: () => unknown, now: Date = new Date()) {
  const day = todayKey(now);
  slots.forEach((slot) => {
    transaction.set(slot.ref, {
      uid: player.uid,
      nickname: player.nickname,
      countryCode: player.countryCode,
      ...scoreRound(slot.kind, slot.data, points, day),
      updatedAt: serverTimestamp(),
    });
  });
}
