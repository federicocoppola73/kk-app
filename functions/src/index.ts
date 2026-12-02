import { initializeApp } from 'firebase-admin/app';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { logger } from 'firebase-functions/v2';
import { levelFromXp } from './level';
import { lastFinishedPeriods, prizesFor, topThree, TIME_ZONE } from './periods';

initializeApp();
const db = getFirestore();

/**
 * Premia i primi tre di un torneo concluso (100/50/20 XP). Sicura da rilanciare:
 * - il torneo viene segnato come pagato (tournaments/{id}.prizesPaidAt);
 * - ogni premio è un bonus users/{uid}/bonuses/prize_{id}, scritto nella stessa transazione degli XP.
 */
export async function payPrizes(periodId: string): Promise<void> {
  const periodRef = db.collection('tournaments').doc(periodId);
  if ((await periodRef.get()).data()?.prizesPaidAt) {
    logger.info('Premi già pagati', { periodId });
    return;
  }
  const snapshot = await db.collection('tournaments').doc(periodId).collection('entries').get();
  const ranked = topThree(snapshot.docs.map((doc) => {
    const data = doc.data();
    const updated = data.updatedAt as { toMillis?: () => number } | undefined;
    return { uid: doc.id, score: typeof data.score === 'number' ? data.score : 0, updatedMs: typeof updated?.toMillis === 'function' ? updated.toMillis() : 0 };
  }), prizesFor(periodId));

  const winners: Array<{ uid: string; place: number; xp: number; score: number }> = [];
  for (const winner of ranked) {
    const userRef = db.collection('users').doc(winner.uid);
    const bonusRef = userRef.collection('bonuses').doc(`prize_${periodId}`);
    const leaderboardRef = db.collection('leaderboard').doc(winner.uid);
    const paid = await db.runTransaction(async (tx) => {
      const [user, bonus] = await Promise.all([tx.get(userRef), tx.get(bonusRef)]);
      if (!user.exists || bonus.exists) return false; // account eliminato oppure già premiato
      const profile = user.data() ?? {};
      const xp = (typeof profile.xp === 'number' ? profile.xp : 0) + winner.xp;
      const level = levelFromXp(xp);
      tx.set(bonusRef, { kind: 'tournament', xp: winner.xp, place: winner.place, periodId, createdAt: FieldValue.serverTimestamp() });
      tx.update(userRef, { xp, level, updatedAt: FieldValue.serverTimestamp() });
      tx.set(leaderboardRef, { xp, level, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
      return true;
    });
    if (paid) winners.push({ uid: winner.uid, place: winner.place, xp: winner.xp, score: winner.score });
  }
  await periodRef.set({ prizesPaidAt: FieldValue.serverTimestamp(), winners }, { merge: true });
  logger.info('Premi pagati', { periodId, winners });
}

/** Ogni lunedì alle 00:15 (ora di Roma) chiude il weekend e la settimana appena finiti. */
export const payTournamentPrizes = onSchedule({ schedule: '15 0 * * 1', timeZone: TIME_ZONE, region: 'europe-west1', timeoutSeconds: 300 }, async () => {
  const { weekId, weekendId } = lastFinishedPeriods(new Date());
  await payPrizes(weekendId);
  await payPrizes(weekId);
});
