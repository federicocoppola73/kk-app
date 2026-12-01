import { collection, onSnapshot, orderBy, query, Timestamp } from 'firebase/firestore';
import { db } from './firebase';
import type { MissionMetric } from '../data/challenges';

export type WeeklyStats = Record<MissionMetric, number>;

export const EMPTY_WEEKLY_STATS: WeeklyStats = { quizzes: 0, correctAnswers: 0, playerCorrect: 0 };

/** Monday 00:00 (local time) of the week containing `now`. */
export function startOfWeek(now: Date = new Date()): Date {
  const day = (now.getDay() + 6) % 7; // Monday = 0
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() - day);
}

/**
 * Live weekly counters derived from the user's saved quiz results (the same data as the Profile history).
 * Results still waiting for the server timestamp are counted as "now".
 */
export function subscribeWeeklyStats(uid: string, onValue: (stats: WeeklyStats, dailyResultIds: string[]) => void, onError?: (error: Error) => void) {
  const since = startOfWeek().getTime();
  const resultsQuery = query(collection(db, 'users', uid, 'results'), orderBy('completedAt', 'desc'));
  return onSnapshot(resultsQuery, (snapshot) => {
    const stats: WeeklyStats = { ...EMPTY_WEEKLY_STATS };
    const dailyIds: string[] = [];
    snapshot.docs.forEach((item) => {
      const data = item.data();
      if (item.id.startsWith('daily_')) dailyIds.push(item.id);
      const completed = data.completedAt instanceof Timestamp ? data.completedAt.toDate().getTime() : Date.now();
      if (completed < since) return;
      const correct = typeof data.correctAnswers === 'number' ? data.correctAnswers : 0;
      stats.quizzes += 1;
      stats.correctAnswers += correct;
      if (data.mode === 'player') stats.playerCorrect += correct;
    });
    onValue(stats, dailyIds);
  }, onError);
}
