import { collection, onSnapshot, orderBy, query, Timestamp } from 'firebase/firestore';
import { db } from './firebase';
import type { MissionMetric } from '../data/challenges';
import { weekKey } from './dailyChallenge';

export type WeeklyStats = Record<MissionMetric, number>;

export const EMPTY_WEEKLY_STATS: WeeklyStats = {
  quizzes: 0, correctAnswers: 0,
  playerCorrect: 0, clubCorrect: 0, stadiumCorrect: 0, careerCorrect: 0, coachCorrect: 0, competitionCorrect: 0,
  goodRounds: 0, perfectRounds: 0, distinctModes: 0, noHintRounds: 0,
};

/** Monday 00:00 (local time) of the week containing `now`. */
export function startOfWeek(now: Date = new Date()): Date {
  const [y, m, d] = weekKey(now).split('-').map(Number);
  return new Date(y, m - 1, d);
}

const MODE_METRIC: Record<string, MissionMetric> = {
  player: 'playerCorrect', club: 'clubCorrect', stadium: 'stadiumCorrect', career: 'careerCorrect', coach: 'coachCorrect', competition: 'competitionCorrect',
};

/**
 * Live weekly counters derived from the user's saved quiz results (the same data as the Profile history).
 * Results still waiting for the server timestamp are counted as "now".
 */
export function subscribeWeeklyStats(uid: string, onValue: (stats: WeeklyStats) => void, onError?: (error: Error) => void) {
  const since = startOfWeek().getTime();
  const resultsQuery = query(collection(db, 'users', uid, 'results'), orderBy('completedAt', 'desc'));
  return onSnapshot(resultsQuery, (snapshot) => {
    const stats: WeeklyStats = { ...EMPTY_WEEKLY_STATS };
    const modes = new Set<string>();
    snapshot.docs.forEach((item) => {
      const data = item.data();
      const completed = data.completedAt instanceof Timestamp ? data.completedAt.toDate().getTime() : Date.now();
      if (completed < since) return;
      const correct = typeof data.correctAnswers === 'number' ? data.correctAnswers : 0;
      stats.quizzes += 1;
      stats.correctAnswers += correct;
      const modeMetric = MODE_METRIC[String(data.mode)];
      if (modeMetric) { stats[modeMetric] += correct; modes.add(String(data.mode)); }
      if (correct >= 7) stats.goodRounds += 1;
      if (correct >= 10) stats.perfectRounds += 1;
      if (data.hintsUsed === 0 && correct >= 5) stats.noHintRounds += 1;
    });
    stats.distinctModes = modes.size;
    onValue(stats);
  }, onError);
}
