import {
  collection,
  doc,
  runTransaction,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from './firebase';
import { syncLeaderboardEntry } from './userProfile';

export type QuizMode = 'player' | 'club' | 'career' | 'stadium';

export type CompletedQuizResult = {
  mode: QuizMode;
  points: number;
  correctAnswers: number;
  totalQuestions: number;
};

export type RecordQuizResultOutcome = 'created' | 'already-exists';

/**
 * XP rewards are shared by all four quiz modes.
 * Rewards are based on the final number of correct answers, not per answer.
 */
export function calculateQuizXp(correctAnswers: number): number {
  if (!Number.isSafeInteger(correctAnswers) || correctAnswers < 0 || correctAnswers > 10) {
    throw new Error('Correct answers must be an integer between 0 and 10.');
  }

  if (correctAnswers <= 2) return 5;
  if (correctAnswers <= 4) return 10;
  if (correctAnswers <= 6) return 20;
  if (correctAnswers <= 8) return 30;
  if (correctAnswers === 9) return 40;
  return 50;
}

/**
 * One level is earned for every 100 cumulative XP.
 * Level 1 therefore covers 0–99 XP.
 */
export function calculateLevel(totalXp: number): number {
  return Math.floor(totalXp / 100) + 1;
}

/**
 * Creates a unique result ID for one quiz attempt.
 * Keep this ID for retries of the same attempt; create a new one on restart.
 */
export function createQuizResultId(uid: string): string {
  return doc(collection(db, 'users', uid, 'results')).id;
}

/**
 * Stores a completed test quiz once and awards its XP in the same transaction.
 * This client-side award is suitable for development/testing only; before
 * production, move score validation and XP awarding to trusted server code.
 */
export async function recordCompletedQuiz(
  uid: string,
  resultId: string,
  result: CompletedQuizResult,
): Promise<RecordQuizResultOutcome> {
  if (!uid.trim() || !resultId.trim()) {
    throw new Error('A user ID and result ID are required.');
  }

  const { mode, points, correctAnswers, totalQuestions } = result;

  if (
    !['player', 'club', 'career', 'stadium'].includes(mode) ||
    !Number.isSafeInteger(points) ||
    points < 0 ||
    points > 2000 ||
    !Number.isSafeInteger(correctAnswers) ||
    !Number.isSafeInteger(totalQuestions) ||
    totalQuestions !== 10 ||
    correctAnswers < 0 ||
    correctAnswers > totalQuestions
  ) {
    throw new Error('The quiz result contains invalid values.');
  }

  const resultRef = doc(db, 'users', uid, 'results', resultId);
  const profileRef = doc(db, 'users', uid);
  const challengeRef = doc(db, 'users', uid, 'challengeState', 'current');
  const baseXpAwarded = calculateQuizXp(correctAnswers);

  return runTransaction(db, async (transaction) => {
    const existing = await transaction.get(resultRef);
    if (existing.exists()) return 'already-exists';

    const [profileSnapshot, challengeSnapshot] = await Promise.all([transaction.get(profileRef), transaction.get(challengeRef)]);
    if (!profileSnapshot.exists()) {
      throw new Error('The user profile is not ready yet. Please try again.');
    }

    const profile = profileSnapshot.data();
    const challenge = challengeSnapshot.exists() ? challengeSnapshot.data() : {};
    const dateParts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
    const dateValues = Object.fromEntries(dateParts.filter((part) => part.type !== 'literal').map((part) => [part.type, part.value]));
    const today = `${dateValues.year}-${dateValues.month}-${dateValues.day}`;
    const todayParts = today.split('-').map(Number);
    const todayUtc = new Date(Date.UTC(todayParts[0], todayParts[1] - 1, todayParts[2]));
    const mondayUtc = new Date(todayUtc);
    mondayUtc.setUTCDate(todayUtc.getUTCDate() - ((todayUtc.getUTCDay() + 6) % 7));
    const weekStart = mondayUtc.toISOString().slice(0, 10);
    const dailyCount = 1;
    const weeklyCount = Math.min(5, (challenge.weekStart === weekStart ? Number(challenge.weeklyCount) || 0 : 0) + 1);
    const dailyCompleted = challenge.dailyDate === today ? challenge.dailyCompleted === true : false;
    const weeklyCompleted = challenge.weekStart === weekStart ? challenge.weeklyCompleted === true : false;
    const dailyBonus = !dailyCompleted ? 5 : 0;
    const weeklyBonus = !weeklyCompleted && weeklyCount >= 5 ? 20 : 0;
    const bonusXpAwarded = dailyBonus + weeklyBonus;
    const xpAwarded = baseXpAwarded + bonusXpAwarded;
    const currentXp = typeof profile.xp === 'number' ? profile.xp : 0;
    const nextXp = currentXp + xpAwarded;
    const currentPoints = typeof profile.points === 'number' ? profile.points : 0;
    const nextPoints = currentPoints + points;

    await syncLeaderboardEntry(transaction, uid, { nickname: String(profile.nickname), nicknameKey: String(profile.nicknameKey), countryCode: typeof profile.countryCode === 'string' ? profile.countryCode : null, xp: nextXp, points: nextPoints, level: calculateLevel(nextXp) });

    transaction.set(challengeRef, { dailyDate: today, dailyCount, dailyCompleted: dailyCompleted || dailyBonus > 0, weekStart, weeklyCount, weeklyCompleted: weeklyCompleted || weeklyBonus > 0, lastResultId: resultId, lastBonusXpAwarded: bonusXpAwarded, updatedAt: serverTimestamp() }, { merge: true });

    transaction.set(resultRef, {
      mode,
      points,
      correctAnswers,
      totalQuestions,
      verification: 'unverified',
      completedAt: serverTimestamp(),
    });

    transaction.update(profileRef, {
      xp: nextXp,
      points: nextPoints,
      level: calculateLevel(nextXp),
      lastAwardedResultId: resultId,
      updatedAt: serverTimestamp(),
    });

    return 'created';
  });
}
