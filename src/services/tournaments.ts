import { useEffect, useState } from 'react';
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
/** Weekend: only the best 10 rounds of the whole weekend count. Week: only the best 5 rounds of each day count. */
export const WEEKEND_BEST_ROUNDS = 10;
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

export type TournamentEntry = { uid: string; nickname: string; countryCode: string | null; score: number; rounds: number; /** Weekend: points of the valid rounds, best first. */ top: number[]; /** Week: valid rounds of each day (YYYY-MM-DD), best first. */ days: Record<string, number[]> };

function readEntry(id: string, data: DocumentData): TournamentEntry {
  return {
    uid: id,
    nickname: typeof data.nickname === 'string' ? data.nickname : 'Player',
    countryCode: typeof data.countryCode === 'string' ? data.countryCode : null,
    score: typeof data.score === 'number' ? data.score : 0,
    rounds: typeof data.rounds === 'number' ? data.rounds : 0,
    top: numberList(data.top),
    days: Object.fromEntries(Object.entries((data.days ?? {}) as Record<string, unknown>).map(([day, list]) => [day, numberList(list)])),
  };
}

function numberList(value: unknown): number[] {
  return Array.isArray(value) ? value.filter((n): n is number => typeof n === 'number') : [];
}

export type ValidRounds = { valid: number; max: number; toBeat: number };

/** How many of my rounds count right now and which score a new round has to beat to enter (0 = any score enters). */
export function validRounds(kind: TournamentKind, entry: TournamentEntry | null, day: string): ValidRounds {
  if (kind === 'weekend') {
    const list = entry?.top ?? [];
    return { valid: Math.min(list.length, WEEKEND_BEST_ROUNDS), max: WEEKEND_BEST_ROUNDS, toBeat: list.length >= WEEKEND_BEST_ROUNDS ? list[WEEKEND_BEST_ROUNDS - 1] : 0 };
  }
  const list = entry?.days[day] ?? [];
  return { valid: Math.min(list.length, BEST_ROUNDS_PER_DAY), max: BEST_ROUNDS_PER_DAY, toBeat: list.length >= BEST_ROUNDS_PER_DAY ? list[BEST_ROUNDS_PER_DAY - 1] : 0 };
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
    // Entries written before the cap existed have no `top`: their score counts as one block.
    const previous = Array.isArray(data?.top) ? (data!.top as unknown[]).filter((n): n is number => typeof n === 'number') : (typeof data?.score === 'number' && data.score > 0 ? [data.score] : []);
    const top = [...previous, points].sort((a, b) => b - a).slice(0, WEEKEND_BEST_ROUNDS);
    return { score: top.reduce((sum, n) => sum + n, 0), rounds, top };
  }
  const days: Record<string, number[]> = {};
  Object.entries((data?.days ?? {}) as Record<string, unknown>).forEach(([d, list]) => {
    if (Array.isArray(list)) days[d] = list.filter((n): n is number => typeof n === 'number');
  });
  days[day] = [...(days[day] ?? []), points].sort((a, b) => b - a).slice(0, BEST_ROUNDS_PER_DAY);
  const score = Object.values(days).reduce((sum, list) => sum + list.reduce((a, b) => a + b, 0), 0);
  return { score, rounds, days };
}


/** What a just-finished round did to my tournament entry (shown on the result screen). */
export type TournamentFeedback = { kind: TournamentKind; points: number; entered: boolean; valid: number; max: number; toBeat: number };

export function roundFeedback(kind: TournamentKind, data: DocumentData | null, points: number, day: string): TournamentFeedback {
  const before = validRounds(kind, data ? readEntry('', data) : null, day);
  const next = scoreRound(kind, data, points, day);
  const afterEntry = readEntry('', { top: 'top' in next ? next.top : [], days: 'days' in next ? next.days : {} });
  const after = validRounds(kind, afterEntry, day);
  const entered = points > 0 && (before.valid < before.max || points > before.toBeat);
  return { kind, points, entered, valid: after.valid, max: after.max, toBeat: after.toBeat };
}

let lastFeedback: TournamentFeedback[] = [];
const feedbackListeners = new Set<() => void>();
export function setTournamentFeedback(list: TournamentFeedback[]) { lastFeedback = list; feedbackListeners.forEach((fn) => fn()); }
export const clearTournamentFeedback = () => setTournamentFeedback([]);
/** Live value of the last round's tournament feedback (empty for guests or when no tournament is open). */
export function useTournamentFeedback(): TournamentFeedback[] {
  const [value, setValue] = useState(lastFeedback);
  useEffect(() => {
    const listener = () => setValue(lastFeedback);
    feedbackListeners.add(listener);
    listener();
    return () => { feedbackListeners.delete(listener); };
  }, []);
  return value;
}

export function writeTournamentSlots(transaction: Transaction, slots: RoundTournamentState, player: { uid: string; nickname: string; countryCode: string | null }, points: number, serverTimestamp: () => unknown, now: Date = new Date()): TournamentFeedback[] {
  const day = todayKey(now);
  return slots.map((slot) => {
    transaction.set(slot.ref, {
      uid: player.uid,
      nickname: player.nickname,
      countryCode: player.countryCode,
      ...scoreRound(slot.kind, slot.data, points, day),
      updatedAt: serverTimestamp(),
    });
    return roundFeedback(slot.kind, slot.data, points, day);
  });
}
