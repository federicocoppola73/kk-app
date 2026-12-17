import {
  collection,
  doc,
  runTransaction,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from './firebase';
import { syncLeaderboardEntry } from './userProfile';
import { levelFromXp } from '../utils/level';
import { clearTournamentFeedback, readTournamentSlots, setTournamentFeedback, writeTournamentSlots, type TournamentFeedback } from './tournaments';

export type QuizMode = 'player' | 'club' | 'career' | 'stadium' | 'coach' | 'competition';
/** Modalità con risultato salvato: i sei quiz e le due Chrono. */
export type ResultMode = QuizMode | 'chrono-player' | 'chrono-venue';
const RESULT_MODES: ResultMode[] = ['player', 'club', 'career', 'stadium', 'coach', 'competition', 'chrono-player', 'chrono-venue'];

export type CompletedQuizResult = {
  mode: ResultMode;
  points: number;
  correctAnswers: number;
  totalQuestions: number;
  /** Hints used during the round (used by challenge conditions such as "no hints"). */
  hintsUsed?: number;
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
  if (correctAnswers <= 6) return 15;
  if (correctAnswers <= 8) return 20;
  if (correctAnswers === 9) return 30;
  return 40;
}

/**
 * Level for a cumulative XP total (200 XP per level at first, growing by 50 every 5 levels).
 * See utils/level.ts and xpStart() in firestore.rules.
 */
export function calculateLevel(totalXp: number): number {
  return levelFromXp(totalXp);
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
  const hintsUsed = Number.isSafeInteger(result.hintsUsed) ? Math.max(0, Math.min(50, result.hintsUsed as number)) : 0;

  if (
    !RESULT_MODES.includes(mode) ||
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
  const xpAwarded = calculateQuizXp(correctAnswers);

  // Le modalità Chrono contano per XP, punti e classifiche generali, ma restano fuori dai tornei weekend e settimanale.
  const countsForTournaments = !mode.startsWith('chrono-');

  clearTournamentFeedback();
  let feedback: TournamentFeedback[] = [];
  const outcome = await runTransaction(db, async (transaction) => {
    const existing = await transaction.get(resultRef);
    if (existing.exists()) return 'already-exists' as const;

    const profileSnapshot = await transaction.get(profileRef);
    if (!profileSnapshot.exists()) {
      throw new Error('The user profile is not ready yet. Please try again.');
    }

    const profile = profileSnapshot.data();
    const tournamentSlots = countsForTournaments ? await readTournamentSlots(transaction, uid) : null;
    const currentXp = typeof profile.xp === 'number' ? profile.xp : 0;
    const nextXp = currentXp + xpAwarded;
    const currentPoints = typeof profile.points === 'number' ? profile.points : 0;
    const nextPoints = currentPoints + points;

    await syncLeaderboardEntry(transaction, uid, { nickname: String(profile.nickname), nicknameKey: String(profile.nicknameKey), countryCode: typeof profile.countryCode === 'string' ? profile.countryCode : null, xp: nextXp, points: nextPoints, level: calculateLevel(nextXp) });

    if (tournamentSlots) feedback = writeTournamentSlots(transaction, tournamentSlots, { uid, nickname: String(profile.nickname), countryCode: typeof profile.countryCode === 'string' ? profile.countryCode : null }, points, serverTimestamp);

    transaction.set(resultRef, {
      mode,
      points,
      correctAnswers,
      totalQuestions,
      verification: 'unverified',
      hintsUsed,
      completedAt: serverTimestamp(),
    });

    transaction.update(profileRef, {
      xp: nextXp,
      points: nextPoints,
      level: calculateLevel(nextXp),
      lastAwardedResultId: resultId,
      updatedAt: serverTimestamp(),
    });

    return 'created' as const;
  });
  if (outcome === 'created') setTournamentFeedback(feedback);
  return outcome;
}
