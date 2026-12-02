import { initializeApp } from 'firebase-admin/app';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { onDocumentUpdated } from 'firebase-functions/v2/firestore';
import { logger } from 'firebase-functions/v2';
import { applyDuelXp, isAbandoned, planDuelXp, ROUND_LIMIT_MS, type DuelDoc } from './duels';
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

/** Ogni lunedì alle 00:05 (ora di Roma) chiude il weekend e la settimana appena finiti. */
export const payTournamentPrizes = onSchedule({ schedule: '5 0 * * 1', timeZone: TIME_ZONE, region: 'europe-west1', timeoutSeconds: 300 }, async () => {
  const { weekId, weekendId } = lastFinishedPeriods(new Date());
  await payPrizes(weekendId);
  await payPrizes(weekId);
});

/**
 * Sposta la posta di un duello concluso: il vincitore guadagna la posta, il perdente la perde (minimo 0 XP),
 * il pareggio non cambia nulla. I duelli scaduti non vengono mai conclusi, quindi non muovono XP.
 * Sicura da rilanciare: il duello viene segnato con xpSettled nella stessa transazione.
 */
export async function settleDuel(duelId: string): Promise<void> {
  const duelRef = db.collection('duels').doc(duelId);
  await db.runTransaction(async (tx) => {
    const duelSnap = await tx.get(duelRef);
    const duel = duelSnap.data() as DuelDoc | undefined;
    if (!duel || duel.xpSettled) return;
    const plan = planDuelXp(duel);
    if (plan === 'no-transfer') {
      if (duel.status === 'finished') tx.update(duelRef, { xpSettled: true, xpDelta: null, xpSettledAt: FieldValue.serverTimestamp() });
      return;
    }
    const winnerRef = db.collection('users').doc(plan.winnerUid);
    const loserRef = db.collection('users').doc(plan.loserUid);
    const [winnerSnap, loserSnap] = await Promise.all([tx.get(winnerRef), tx.get(loserRef)]);
    const xpOf = (snap: FirebaseFirestore.DocumentSnapshot) => (typeof snap.data()?.xp === 'number' ? (snap.data()?.xp as number) : 0);
    const result = applyDuelXp(winnerSnap.exists ? xpOf(winnerSnap) : 0, loserSnap.exists ? xpOf(loserSnap) : null, plan.stake);
    if (winnerSnap.exists) {
      const level = levelFromXp(result.winnerXp);
      tx.update(winnerRef, { xp: result.winnerXp, level, updatedAt: FieldValue.serverTimestamp() });
      tx.set(db.collection('leaderboard').doc(plan.winnerUid), { xp: result.winnerXp, level, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
    }
    if (loserSnap.exists && result.loserXp !== null) {
      const level = levelFromXp(result.loserXp);
      tx.update(loserRef, { xp: result.loserXp, level, updatedAt: FieldValue.serverTimestamp() });
      tx.set(db.collection('leaderboard').doc(plan.loserUid), { xp: result.loserXp, level, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
    }
    tx.update(duelRef, { xpSettled: true, xpDelta: { winner: plan.stake, loser: -result.lost }, xpSettledAt: FieldValue.serverTimestamp() });
  });
  logger.info('Duello regolato', { duelId });
}

/** Parte quando un duello passa a "concluso" (il database è a Milano, europe-west8: la funzione deve stare nella stessa regione). */
export const settleDuelXp = onDocumentUpdated({ document: 'duels/{duelId}', region: 'europe-west8' }, async (event) => {
  const before = event.data?.before.data();
  const after = event.data?.after.data();
  if (!before || !after || before.status === 'finished' || after.status !== 'finished') return;
  await settleDuel(event.params.duelId);
});

const startedMs = (value: unknown): number | null => {
  const ts = value as { toMillis?: () => number } | null | undefined;
  return typeof ts?.toMillis === 'function' ? ts.toMillis() : null;
};

/**
 * Chi apre una sfida e non la finisce entro 30 minuti perde a tavolino: la sfida passa a "conclusa" con vittoria
 * dello sfidante e il trigger settleDuelXp sposta la posta. Chi non apre mai la sfida non perde nulla (duello scaduto).
 */
export async function forfeitAbandonedDuels(now: Date = new Date()): Promise<number> {
  const cutoff = new Date(now.getTime() - ROUND_LIMIT_MS);
  const from = new Date(now.getTime() - 48 * 3600 * 1000);
  // Solo un intervallo su opponentStartedAt (niente indice composto): i duelli già conclusi si scartano qui sotto.
  const snapshot = await db.collection('duels').where('opponentStartedAt', '>=', from).where('opponentStartedAt', '<=', cutoff).limit(300).get();
  let closed = 0;
  for (const doc of snapshot.docs) {
    const duelRef = doc.ref;
    const done = await db.runTransaction(async (tx) => {
      const fresh = await tx.get(duelRef);
      const data = fresh.data();
      if (!data) return false;
      if (!isAbandoned({ ...(data as DuelDoc), opponentResult: data.opponentResult, opponentStartedMs: startedMs(data.opponentStartedAt) }, now.getTime())) return false;
      tx.update(duelRef, { opponentResult: { correct: 0, points: 0, forfeit: true }, status: 'finished', winner: 'challenger' });
      return true;
    });
    if (done) closed += 1;
  }
  if (closed > 0) logger.info('Sconfitte d’ufficio', { closed });
  return closed;
}

/** Ogni 5 minuti controlla le sfide aperte e non finite. */
export const closeAbandonedDuels = onSchedule({ schedule: 'every 5 minutes', region: 'europe-west1', timeoutSeconds: 120 }, async () => {
  await forfeitAbandonedDuels();
});
