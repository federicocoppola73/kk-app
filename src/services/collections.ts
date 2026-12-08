import { doc, onSnapshot, runTransaction, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase';
import { getRomeDateKey } from './dailyRewards';
import { calculateLevel } from './quizResults';
import { syncLeaderboardEntry } from './userProfile';
import { DROP_WEIGHT, DUPLICATE_XP, MAX_DUPLICATES_IN_A_ROW, UNDICI, type Card } from '../data/collections';

export type CardCounts = Record<string, number>;
export type CardDrop = { card: Card; duplicate: boolean; xpAwarded: number; owned: number };

const collectionRef = (uid: string) => doc(db, 'users', uid, 'collections', 'undici');
export const ownedCount = (counts: CardCounts) => UNDICI.filter((card) => (counts[card.id] ?? 0) > 0).length;

function drawCard(counts: CardCounts, duplicatesInARow: number): Card {
  const missing = UNDICI.filter((card) => !counts[card.id]);
  const pool = duplicatesInARow >= MAX_DUPLICATES_IN_A_ROW && missing.length > 0 ? missing : UNDICI;
  let roll = Math.random() * pool.reduce((sum, card) => sum + DROP_WEIGHT[card.rarity], 0);
  for (const card of pool) {
    roll -= DROP_WEIGHT[card.rarity];
    if (roll < 0) return card;
  }
  return pool[pool.length - 1];
}

/**
 * One card per Europe/Rome day, after the daily reward. A duplicate becomes XP through a one-time bonus document.
 * Client-side flow like the daily reward: not a trusted anti-cheat system.
 */
export async function claimDailyCard(uid: string): Promise<CardDrop | null> {
  const day = getRomeDateKey();
  const ref = collectionRef(uid);
  const profileRef = doc(db, 'users', uid);
  return runTransaction(db, async (transaction) => {
    const [snapshot, profileSnapshot] = await Promise.all([transaction.get(ref), transaction.get(profileRef)]);
    if (!profileSnapshot.exists()) throw new Error('profile-not-ready');
    const state = snapshot.exists() ? snapshot.data() : {};
    if (state.lastDay === day) return null;

    const counts: CardCounts = { ...((state.counts as CardCounts | undefined) ?? {}) };
    const duplicatesInARow = Number(state.duplicatesInARow) || 0;
    const card = drawCard(counts, duplicatesInARow);
    const duplicate = (counts[card.id] ?? 0) > 0;
    counts[card.id] = (counts[card.id] ?? 0) + 1;
    const xpAwarded = duplicate ? DUPLICATE_XP[card.rarity] : 0;

    if (xpAwarded > 0) {
      const profile = profileSnapshot.data();
      const nextXp = (typeof profile.xp === 'number' ? profile.xp : 0) + xpAwarded;
      const bonusId = `card_${day}`;
      await syncLeaderboardEntry(transaction, uid, {
        nickname: String(profile.nickname),
        nicknameKey: String(profile.nicknameKey),
        countryCode: typeof profile.countryCode === 'string' ? profile.countryCode : null,
        xp: nextXp,
        points: typeof profile.points === 'number' ? profile.points : 0,
        level: calculateLevel(nextXp),
      });
      transaction.set(doc(db, 'users', uid, 'bonuses', bonusId), { kind: 'card', xp: xpAwarded, createdAt: serverTimestamp() });
      transaction.update(profileRef, { xp: nextXp, level: calculateLevel(nextXp), lastAwardedBonusId: bonusId, updatedAt: serverTimestamp() });
    }

    transaction.set(ref, { counts, lastDay: day, duplicatesInARow: duplicate ? duplicatesInARow + 1 : 0, updatedAt: serverTimestamp() });
    return { card, duplicate, xpAwarded, owned: ownedCount(counts) };
  });
}

export function subscribeCards(uid: string, onValue: (counts: CardCounts) => void, onError?: (error: Error) => void) {
  return onSnapshot(collectionRef(uid), (snapshot) => onValue((snapshot.data()?.counts as CardCounts | undefined) ?? {}), onError);
}
