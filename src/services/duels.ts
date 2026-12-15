import { DUEL_ROUND_SIZE } from '../utils/duelRound';
import { collection, doc, getDoc, getDocs, limit, onSnapshot, query, runTransaction, serverTimestamp, setDoc, Timestamp, where } from 'firebase/firestore';
import { db } from './firebase';
import { todayKey } from './dailyChallenge';
import { normalizeNickname } from './userProfile';
import type { QuizMode } from '../data/challenges';

/**
 * Head-to-head duels (the XP stake is moved by the settleDuelXp Cloud Function when the duel is finished).
 *
 * duels/{code}: the document ID is an 8-character code that can be shared with a friend.
 *  - The challenger plays the round first; the duel document is created only when that round is finished,
 *    so there are never half-made duels. Both players get the same questions from the shared `seed`.
 *  - The opponent has 24 hours (expiresAt) to play. Opening the round marks opponentStartedAt: leaving
 *    without finishing counts as a forfeit (0 correct), so nobody can preview the questions.
 *  - Winner: more correct answers, then more points, otherwise a draw.
 *  - pool: 'user' (invited by nickname), 'random' (first registered player who accepts) or 'code' (shared code).
 */
export const DUEL_STAKES = [20, 30, 40, 50] as const;
export const DUEL_ROUND_HOURS = 24;
export const DUELS_PER_PAIR_PER_DAY = 3;
/** Extra time after the deadline to finish a round that was already started. */
const DUEL_GRACE_MS = 30 * 60 * 1000;
/** The XP stake is moved on the server (functions/src/index.ts, settleDuelXp): deploy the functions before releasing the app. */
export const DUEL_XP_ENABLED = true;

export type DuelPool = 'user' | 'random' | 'code';
export type DuelStatus = 'open' | 'pending' | 'finished';
export type DuelWinner = 'challenger' | 'opponent' | 'draw';
export type DuelResult = { correct: number; points: number; forfeit?: boolean };

export type Duel = {
  id: string;
  challengerUid: string;
  challengerNick: string;
  challengerCountry: string | null;
  opponentUid: string | null;
  opponentNick: string | null;
  participants: string[];
  pool: DuelPool;
  status: DuelStatus;
  mode: QuizMode;
  stake: number;
  seed: string;
  /** Domande esatte del round (vedi utils/duelRound): presente solo se lo sfidante ha giocato con i giocatori scaricati. */
  round: string[] | null;
  challengerResult: DuelResult;
  opponentResult: DuelResult | null;
  opponentStarted: boolean;
  winner: DuelWinner | null;
  pairKey: string | null;
  dayKey: string;
  createdAt: number;
  expiresAt: number;
};

export type DuelOpponentChoice = { type: 'user'; uid: string; nickname: string } | { type: 'random' } | { type: 'code' };

/** What a quiz screen needs to play a duel round. */
export type DuelRun =
  | { role: 'create'; id: string; seed: string; mode: QuizMode; stake: number; opponent: DuelOpponentChoice; /** Compilato dalla schermata del quiz quando usa i giocatori scaricati. */ round?: string[] | null }
  | { role: 'respond'; id: string; seed: string; mode: QuizMode; round?: string[] | null };

export type DuelSettled =
  | { kind: 'created'; code: string; pool: DuelPool; opponentNick: string | null }
  | { kind: 'finished'; outcome: 'win' | 'loss' | 'draw'; mine: DuelResult; theirs: DuelResult; theirNick: string };

/** What the opponent gets back after closing a duel: the outcome plus both scores. */
export type DuelFinished = { outcome: 'win' | 'loss' | 'draw'; mine: DuelResult; theirs: DuelResult; theirNick: string };

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function randomText(length: number): string {
  let out = '';
  for (let i = 0; i < length; i += 1) out += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
  return out;
}
export const newDuelCode = () => randomText(8);
export const newDuelSeed = () => randomText(12);
export const normalizeDuelCode = (value: string) => value.toUpperCase().replace(/[^A-Z0-9]/g, '');

export const pairKeyOf = (a: string, b: string) => [a, b].sort().join('_');

export function decideWinner(challenger: DuelResult, opponent: DuelResult): DuelWinner {
  if (challenger.correct !== opponent.correct) return challenger.correct > opponent.correct ? 'challenger' : 'opponent';
  if (challenger.points !== opponent.points) return challenger.points > opponent.points ? 'challenger' : 'opponent';
  return 'draw';
}

function readResult(value: unknown): DuelResult | null {
  if (!value || typeof value !== 'object') return null;
  const v = value as { correct?: unknown; points?: unknown; forfeit?: unknown };
  if (typeof v.correct !== 'number' || typeof v.points !== 'number') return null;
  return { correct: v.correct, points: v.points, ...(v.forfeit === true ? { forfeit: true } : {}) };
}

const ms = (value: unknown): number => (value instanceof Timestamp ? value.toMillis() : typeof value === 'number' ? value : 0);

function readDuel(id: string, data: Record<string, any>): Duel | null {
  const challengerResult = readResult(data.challengerResult);
  if (!challengerResult || typeof data.challengerUid !== 'string' || typeof data.seed !== 'string') return null;
  return {
    id,
    challengerUid: data.challengerUid,
    challengerNick: String(data.challengerNick ?? ''),
    challengerCountry: typeof data.challengerCountry === 'string' ? data.challengerCountry : null,
    opponentUid: typeof data.opponentUid === 'string' ? data.opponentUid : null,
    opponentNick: typeof data.opponentNick === 'string' ? data.opponentNick : null,
    participants: Array.isArray(data.participants) ? data.participants.filter((p: unknown): p is string => typeof p === 'string') : [data.challengerUid],
    pool: data.pool === 'random' || data.pool === 'code' ? data.pool : 'user',
    status: data.status === 'finished' ? 'finished' : data.status === 'open' ? 'open' : 'pending',
    mode: data.mode as QuizMode,
    stake: typeof data.stake === 'number' ? data.stake : 20,
    seed: data.seed,
    round: Array.isArray(data.round) && data.round.length === DUEL_ROUND_SIZE && data.round.every((x: unknown) => typeof x === 'string') ? data.round : null,
    challengerResult,
    opponentResult: readResult(data.opponentResult),
    opponentStarted: data.opponentStartedAt != null,
    winner: data.winner === 'challenger' || data.winner === 'opponent' || data.winner === 'draw' ? data.winner : null,
    pairKey: typeof data.pairKey === 'string' ? data.pairKey : null,
    dayKey: typeof data.dayKey === 'string' ? data.dayKey : '',
    createdAt: ms(data.createdAt),
    expiresAt: ms(data.expiresAt),
  };
}

// ---------------------------------------------------------------------------
// Derived state
// ---------------------------------------------------------------------------

export type DuelBucket = 'toPlay' | 'inProgress' | 'waiting' | 'finished' | 'expired';

/** Where a duel stands for player `uid`. A duel nobody answered within 24h is void ("expired"). */
export function duelBucket(duel: Duel, uid: string, now: number): DuelBucket {
  if (duel.status === 'finished') return 'finished';
  const iAmChallenger = duel.challengerUid === uid;
  // Nobody answered in time, or the opponent opened the round and never finished it: the duel is void.
  if (now > duel.expiresAt + DUEL_GRACE_MS || (now > duel.expiresAt && !duel.opponentStarted)) return 'expired';
  if (iAmChallenger) return 'waiting';
  return duel.opponentStarted ? 'inProgress' : 'toPlay';
}

export function duelOutcomeFor(duel: Duel, uid: string): 'win' | 'loss' | 'draw' | null {
  if (duel.status !== 'finished' || !duel.winner) return null;
  if (duel.winner === 'draw') return 'draw';
  const iAmChallenger = duel.challengerUid === uid;
  return (duel.winner === 'challenger') === iAmChallenger ? 'win' : 'loss';
}

export function otherNick(duel: Duel, uid: string): string | null {
  return duel.challengerUid === uid ? duel.opponentNick : duel.challengerNick;
}

export function myStats(duels: Duel[], uid: string) {
  let played = 0; let won = 0; let drawn = 0; let lost = 0;
  for (const duel of duels) {
    const outcome = duelOutcomeFor(duel, uid);
    if (!outcome) continue;
    played += 1;
    if (outcome === 'win') won += 1; else if (outcome === 'draw') drawn += 1; else lost += 1;
  }
  return { played, won, drawn, lost };
}

/** How many duels `uid` already created today with `otherUid` (a pair can have 3 per day). */
export function duelsTodayWith(duels: Duel[], otherUid: string): number {
  const today = todayKey();
  return duels.filter((duel) => duel.dayKey === today && (duel.challengerUid === otherUid || duel.opponentUid === otherUid)).length;
}

// ---------------------------------------------------------------------------
// Reads
// ---------------------------------------------------------------------------

export function subscribeMyDuels(uid: string, onData: (duels: Duel[]) => void, onError: (error: Error) => void): () => void {
  const q = query(collection(db, 'duels'), where('participants', 'array-contains', uid));
  return onSnapshot(q, (snapshot) => {
    const duels = snapshot.docs.map((d) => readDuel(d.id, d.data())).filter((d): d is Duel => d !== null);
    duels.sort((a, b) => b.createdAt - a.createdAt);
    onData(duels);
  }, onError);
}

/** Vittorie del giocatore nei duelli conclusi (usate dal badge "Duellante"). */
export async function countMyDuelWins(uid: string): Promise<number> {
  const snapshot = await getDocs(query(collection(db, 'duels'), where('participants', 'array-contains', uid)));
  const duels = snapshot.docs.map((d) => readDuel(d.id, d.data())).filter((d): d is Duel => d !== null);
  return myStats(duels, uid).won;
}

export async function getDuel(code: string): Promise<Duel | null> {
  const snapshot = await getDoc(doc(db, 'duels', normalizeDuelCode(code)));
  return snapshot.exists() ? readDuel(snapshot.id, snapshot.data()) : null;
}

export type PlayerHit = { uid: string; nickname: string; countryCode: string | null };

export async function searchPlayers(text: string, myUid: string): Promise<PlayerHit[]> {
  const key = normalizeNickname(text);
  if (key.length < 2) return [];
  const q = query(collection(db, 'leaderboard'), where('nicknameKey', '>=', key), where('nicknameKey', '<=', `${key}`), limit(8));
  const snapshot = await getDocs(q);
  return snapshot.docs
    .map((d) => d.data())
    .filter((d) => d.uid !== myUid && typeof d.nickname === 'string')
    .map((d) => ({ uid: String(d.uid), nickname: String(d.nickname), countryCode: typeof d.countryCode === 'string' ? d.countryCode : null }));
}

/** A random open duel from someone else, skipping pairs that already played 3 times today. */
export async function findRandomOpenDuel(myUid: string, myDuels: Duel[]): Promise<Duel | null> {
  const q = query(collection(db, 'duels'), where('status', '==', 'open'), where('pool', '==', 'random'), limit(40));
  const snapshot = await getDocs(q);
  const now = Date.now();
  const candidates = snapshot.docs
    .map((d) => readDuel(d.id, d.data()))
    .filter((d): d is Duel => d !== null && d.challengerUid !== myUid && d.expiresAt > now && duelsTodayWith(myDuels, d.challengerUid) < DUELS_PER_PAIR_PER_DAY);
  if (candidates.length === 0) return null;
  return candidates[Math.floor(Math.random() * candidates.length)];
}

// ---------------------------------------------------------------------------
// Writes
// ---------------------------------------------------------------------------

export type MyIdentity = { uid: string; nickname: string; countryCode: string | null };

/** Called when the challenger finishes the round: this is the moment the duel is created and sent. */
export async function createDuel(run: Extract<DuelRun, { role: 'create' }>, me: MyIdentity, result: DuelResult): Promise<DuelSettled> {
  const opponent = run.opponent;
  const pool: DuelPool = opponent.type;
  const opponentUid = opponent.type === 'user' ? opponent.uid : null;
  const opponentNick = opponent.type === 'user' ? opponent.nickname : null;
  await setDoc(doc(db, 'duels', run.id), {
    challengerUid: me.uid,
    challengerNick: me.nickname,
    challengerCountry: me.countryCode,
    opponentUid,
    opponentNick,
    participants: opponentUid ? [me.uid, opponentUid] : [me.uid],
    pool,
    status: opponentUid ? 'pending' : 'open',
    mode: run.mode,
    stake: run.stake,
    seed: run.seed,
    ...(run.round && run.round.length === DUEL_ROUND_SIZE ? { round: run.round } : {}),
    challengerResult: { correct: result.correct, points: result.points },
    opponentResult: null,
    opponentStartedAt: null,
    winner: null,
    pairKey: opponentUid ? pairKeyOf(me.uid, opponentUid) : null,
    dayKey: todayKey(),
    createdAt: serverTimestamp(),
    expiresAt: Timestamp.fromMillis(Date.now() + DUEL_ROUND_HOURS * 3600 * 1000),
  });
  return { kind: 'created', code: run.id, pool, opponentNick };
}

export type StartDuelError = 'data-missing' | 'not-found' | 'finished' | 'expired' | 'own' | 'not-yours' | 'pair-limit' | 'already-started';

/**
 * The opponent opens the round: claims an open duel if needed and marks it started.
 * Returns the duel to play, or the reason why it cannot be played.
 */
export async function startDuelAsOpponent(code: string, me: MyIdentity, myDuels: Duel[], canPlay?: (duel: Duel) => boolean): Promise<{ duel: Duel } | { error: StartDuelError }> {
  const ref = doc(db, 'duels', normalizeDuelCode(code));
  return runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(ref);
    if (!snapshot.exists()) return { error: 'not-found' as const };
    const duel = readDuel(snapshot.id, snapshot.data());
    if (!duel) return { error: 'not-found' as const };
    if (duel.status === 'finished') return { error: 'finished' as const };
    if (duel.challengerUid === me.uid) return { error: 'own' as const };
    if (duel.opponentUid && duel.opponentUid !== me.uid) return { error: 'not-yours' as const };
    if (duel.opponentStarted) return { error: 'already-started' as const };
    if (Date.now() > duel.expiresAt) return { error: 'expired' as const };
    // Prima di segnare il round come iniziato: se mancano i giocatori del round non si perde il duello.
    if (canPlay && !canPlay(duel)) return { error: 'data-missing' as const };
    if (!duel.opponentUid && duelsTodayWith(myDuels, duel.challengerUid) >= DUELS_PER_PAIR_PER_DAY) return { error: 'pair-limit' as const };
    transaction.update(ref, {
      opponentUid: me.uid,
      opponentNick: me.nickname,
      participants: [duel.challengerUid, me.uid],
      status: 'pending',
      pairKey: pairKeyOf(duel.challengerUid, me.uid),
      opponentStartedAt: serverTimestamp(),
    });
    return { duel };
  });
}

/** Saves the opponent's result (also used for a forfeit) and closes the duel. */
export async function finishDuelAsOpponent(code: string, uid: string, result: DuelResult): Promise<DuelFinished> {
  const ref = doc(db, 'duels', normalizeDuelCode(code));
  return runTransaction(db, async (transaction) => {
    const snapshot = await transaction.get(ref);
    const duel = snapshot.exists() ? readDuel(snapshot.id, snapshot.data()) : null;
    if (!duel || duel.opponentUid !== uid) throw new Error('duel-not-yours');
    if (duel.status === 'finished') {
      return { outcome: duelOutcomeFor(duel, uid) ?? 'draw', mine: duel.opponentResult ?? result, theirs: duel.challengerResult, theirNick: duel.challengerNick };
    }
    const winner = decideWinner(duel.challengerResult, result);
    transaction.update(ref, {
      opponentResult: { correct: result.correct, points: result.points, ...(result.forfeit ? { forfeit: true } : {}) },
      status: 'finished',
      winner,
    });
    return {
      outcome: winner === 'draw' ? 'draw' as const : winner === 'opponent' ? 'win' as const : 'loss' as const,
      mine: result,
      theirs: duel.challengerResult,
      theirNick: duel.challengerNick,
    };
  });
}

// ---------------------------------------------------------------------------
// Result hand-off from the quiz screens
// ---------------------------------------------------------------------------

type Pending = { run: DuelRun; me: MyIdentity; result: DuelResult };
let pending: Pending | null = null;

/** Saves the round result of a duel. On a network failure the result is kept and retried from the duels screen. */
export async function settleDuelRound(run: DuelRun, me: MyIdentity, result: DuelResult): Promise<DuelSettled> {
  pending = { run, me, result };
  const settled: DuelSettled = run.role === 'create'
    ? await createDuel(run, me, result)
    : { kind: 'finished', ...(await finishDuelAsOpponent(run.id, me.uid, result)) };
  pending = null;
  return settled;
}

/** Retries a result that could not be sent (called when the duels screen opens). */
export async function flushPendingDuel(): Promise<DuelSettled | null> {
  if (!pending) return null;
  const { run, me, result } = pending;
  return settleDuelRound(run, me, result);
}

export const hasPendingDuel = () => pending !== null;

/** Nickname and nationality of the signed-in player, read from the private profile. */
export async function getMyIdentity(uid: string, fallbackNick: string): Promise<MyIdentity> {
  const snapshot = await getDoc(doc(db, 'users', uid));
  const data = snapshot.exists() ? snapshot.data() : null;
  return {
    uid,
    nickname: typeof data?.nickname === 'string' && data.nickname ? data.nickname : fallbackNick,
    countryCode: typeof data?.countryCode === 'string' ? data.countryCode : null,
  };
}
