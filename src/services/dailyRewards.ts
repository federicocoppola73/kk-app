import { doc, runTransaction, serverTimestamp } from 'firebase/firestore';
import { auth, db } from './firebase';
import { calculateLevel } from './quizResults';
import { syncLeaderboardEntry } from './userProfile';
import { DAILY_FACTS, type DailyFact } from '../data/dailyFacts';
import { pickDailyFactByDate, type AutoFacts } from '../data/factOfDay';
import OGGI from '../data/oggi.json';
import { getFacts } from './factsData';

export type DailyHintKind = 'fiftyFifty' | 'revealAnswer';
export type DailyRewardResult = {
  day: number;
  xpAwarded: number;
  hintKind: DailyHintKind | null;
  fact: DailyFact;
  claimDate: string;
};

const MAX_HINTS = 10;
const GAME_STATE_ID = 'main';

export function getRomeDateKey(date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Rome',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const values: Record<string, string> = {};
  for (const part of parts) if (part.type !== 'literal') values[part.type] = part.value;
  return `${values.year}-${values.month}-${values.day}`;
}

function previousDateKey(dateKey: string): string {
  const [year, month, day] = dateKey.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day - 1)).toISOString().slice(0, 10);
}

function factForDate(dateKey: string): DailyFact {
  const [year, month, day] = dateKey.split('-').map(Number);
  return pickDailyFactByDate(getFacts()?.daily ?? DAILY_FACTS, getFacts()?.auto ?? (OGGI as unknown as AutoFacts), 'players', month, day, year) as DailyFact;
}

/**
 * Claims one daily reward per Europe/Rome calendar date.
 * This is an MVP client-side flow, not a trusted anti-cheat system: a modified
 * client can still attempt to forge dates or reward writes.
 */
export async function claimDailyReward(): Promise<DailyRewardResult | null> {
  const uid = auth.currentUser?.uid;
  if (!uid) return null;

  const claimDate = getRomeDateKey();
  const randomDaySevenHint: DailyHintKind = Math.random() < 0.5 ? 'fiftyFifty' : 'revealAnswer';
  const stateRef = doc(db, 'users', uid, 'gameState', GAME_STATE_ID);
  const profileRef = doc(db, 'users', uid);

  return runTransaction(db, async (transaction) => {
    const [stateSnapshot, profileSnapshot] = await Promise.all([
      transaction.get(stateRef),
      transaction.get(profileRef),
    ]);
    if (!profileSnapshot.exists()) throw new Error('profile-not-ready');
    const state = stateSnapshot.exists() ? stateSnapshot.data() : {};
    if (state.dailyClaimDate === claimDate) return null;

    const day = state.dailyClaimDate === previousDateKey(claimDate)
      ? (Number(state.dailyStreakDay) >= 7 ? 1 : Math.max(1, Number(state.dailyStreakDay) || 0) + 1)
      : 1;

    let xpAwarded = day === 1 ? 1 : day === 2 ? 2 : day === 3 ? 3 : day === 5 ? 6 : day === 7 ? 10 : 0;
    let hintKind: DailyHintKind | null = day === 4
      ? 'fiftyFifty'
      : day === 6
        ? 'revealAnswer'
        : day === 7
          ? randomDaySevenHint
          : null;

    const currentFifty = Math.max(0, Math.min(MAX_HINTS, Number(state.fiftyFifty) || 0));
    const currentReveal = Math.max(0, Math.min(MAX_HINTS, Number(state.revealAnswer) || 0));
    let nextFifty = currentFifty;
    let nextReveal = currentReveal;

    if (hintKind === 'fiftyFifty' && nextFifty >= MAX_HINTS) {
      hintKind = nextReveal < MAX_HINTS ? 'revealAnswer' : null;
    } else if (hintKind === 'revealAnswer' && nextReveal >= MAX_HINTS) {
      hintKind = nextFifty < MAX_HINTS ? 'fiftyFifty' : null;
    }

    if (hintKind === 'fiftyFifty') nextFifty += 1;
    if (hintKind === 'revealAnswer') nextReveal += 1;
    if ((day === 4 || day === 6 || day === 7) && !hintKind) xpAwarded += 5;

    const fact = factForDate(claimDate);
    const profile = profileSnapshot.data();
    const currentXp = typeof profile.xp === 'number' ? profile.xp : 0;
    const nextXp = currentXp + xpAwarded;
    const nextLevel = calculateLevel(nextXp);

    if (xpAwarded > 0) {
      await syncLeaderboardEntry(transaction, uid, {
        nickname: String(profile.nickname),
        nicknameKey: String(profile.nicknameKey),
        countryCode: typeof profile.countryCode === 'string' ? profile.countryCode : null,
        xp: nextXp,
        points: typeof profile.points === 'number' ? profile.points : 0,
        level: nextLevel,
      });
      transaction.update(profileRef, { xp: nextXp, level: nextLevel, updatedAt: serverTimestamp() });
    }

    const rewardType = xpAwarded > 0 && hintKind
      ? `xp+${hintKind}`
      : hintKind ?? 'xp';
    transaction.set(stateRef, {
      fiftyFifty: nextFifty,
      revealAnswer: nextReveal,
      dailyClaimDate: claimDate,
      dailyStreakDay: day,
      dailyRewardType: rewardType,
      dailyRewardAmount: hintKind ? 1 : xpAwarded,
      dailyXpAwarded: xpAwarded,
      dailyFactId: fact.id,
      updatedAt: serverTimestamp(),
    }, { merge: true });

    return { day, xpAwarded, hintKind, fact, claimDate };
  });
}
