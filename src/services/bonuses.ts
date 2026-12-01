import { collection, doc, onSnapshot, runTransaction, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase';
import { calculateLevel } from './quizResults';
import { syncLeaderboardEntry } from './userProfile';

export type BonusKind = 'daily' | 'weekly';
export type ClaimOutcome = 'claimed' | 'already-claimed';

/**
 * Claims a one-time bonus. The bonus document has a fixed ID (e.g. "daily_2026-12-01"), so a second claim
 * finds it already there and does nothing; firestore.rules refuse a second write as well.
 * Client-side award: fine for testing, to be moved to trusted server code before production.
 */
export async function claimBonus(uid: string, bonusId: string, kind: BonusKind, xp: number): Promise<ClaimOutcome> {
  if (!uid.trim() || !bonusId.trim() || !Number.isSafeInteger(xp) || xp < 1 || xp > 100) {
    throw new Error('Invalid bonus.');
  }
  const bonusRef = doc(db, 'users', uid, 'bonuses', bonusId);
  const profileRef = doc(db, 'users', uid);
  return runTransaction(db, async (transaction) => {
    if ((await transaction.get(bonusRef)).exists()) return 'already-claimed';
    const profileSnapshot = await transaction.get(profileRef);
    if (!profileSnapshot.exists()) throw new Error('The user profile is not ready yet. Please try again.');
    const currentXp = typeof profileSnapshot.data().xp === 'number' ? profileSnapshot.data().xp : 0;
    const nextXp = currentXp + xp;
    const profile = profileSnapshot.data();
    await syncLeaderboardEntry(transaction, uid, {
      nickname: String(profile.nickname),
      nicknameKey: String(profile.nicknameKey),
      countryCode: typeof profile.countryCode === 'string' ? profile.countryCode : null,
      xp: nextXp,
      points: typeof profile.points === 'number' ? profile.points : 0,
      level: calculateLevel(nextXp),
    });
    transaction.set(bonusRef, { kind, xp, createdAt: serverTimestamp() });
    transaction.update(profileRef, { xp: nextXp, level: calculateLevel(nextXp), lastAwardedBonusId: bonusId, updatedAt: serverTimestamp() });
    return 'claimed';
  });
}

/** IDs of the bonuses already claimed (live). */
export function subscribeClaimedBonuses(uid: string, onValue: (ids: string[]) => void, onError?: (error: Error) => void) {
  return onSnapshot(collection(db, 'users', uid, 'bonuses'), (snapshot) => onValue(snapshot.docs.map((item) => item.id)), onError);
}
