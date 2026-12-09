import { collection, doc, onSnapshot, runTransaction, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from './firebase';
import { getRomeDateKey } from './dailyRewards';
import { calculateLevel } from './quizResults';
import { syncLeaderboardEntry } from './userProfile';
import { ALBUMS, DROP_WEIGHT, DUPLICATE_XP, MAX_DUPLICATES_IN_A_ROW, type Album, type AvatarChoice, type Card } from '../data/collections';

/** albumId -> (cardId -> copie possedute) */
export type AlbumCounts = Record<string, Record<string, number>>;
/** Premio per aver raggiunto metà album (1+1 aiuti) o per averlo completato (2+2 aiuti). Gli aiuti oltre il massimo diventano XP. */
export type AlbumPrize = { kind: 'half' | 'complete'; fiftyFifty: number; revealAnswer: number; xp: number };
export type CardDrop = { album: Album; card: Card; duplicate: boolean; xpAwarded: number; owned: number; prize: AlbumPrize | null };

const MAX_HINTS = 10;
const XP_PER_LOST_HINT = 5;
const PRIZE_HINTS = { half: 1, complete: 2 } as const;
/** Metà album: arrotondata per eccesso (6 su 11, 5 su 10). */
export const halfOf = (album: Album) => Math.ceil(album.cards.length / 2);

// users/{uid}/collections/{albumId}: { counts, updatedAt }; users/{uid}/collections/state: { lastDay, duplicatesInARow, updatedAt }
const collectionDoc = (uid: string, id: string) => doc(db, 'users', uid, 'collections', id);
export const ownedCount = (counts: Record<string, number> | undefined, album: Album) => album.cards.filter((card) => (counts?.[card.id] ?? 0) > 0).length;

function pickWeighted(cards: Card[]): Card {
  let roll = Math.random() * cards.reduce((sum, card) => sum + DROP_WEIGHT[card.rarity], 0);
  for (const card of cards) {
    roll -= DROP_WEIGHT[card.rarity];
    if (roll < 0) return card;
  }
  return cards[cards.length - 1];
}

/**
 * One card per Europe/Rome day, after the daily reward: a random album first, then a card inside it.
 * A duplicate becomes XP through a one-time bonus document. Client-side flow like the daily reward: not anti-cheat.
 */
export async function claimDailyCard(uid: string): Promise<CardDrop | null> {
  const day = getRomeDateKey();
  const stateRef = collectionDoc(uid, 'state');
  const profileRef = doc(db, 'users', uid);
  const gameStateRef = doc(db, 'users', uid, 'gameState', 'main');
  return runTransaction(db, async (transaction) => {
    const [stateSnapshot, profileSnapshot, gameStateSnapshot, ...albumSnapshots] = await Promise.all([
      transaction.get(stateRef),
      transaction.get(profileRef),
      transaction.get(gameStateRef),
      ...ALBUMS.map((album) => transaction.get(collectionDoc(uid, album.id))),
    ]);
    if (!profileSnapshot.exists()) throw new Error('profile-not-ready');

    // Prima versione (solo "undici"): lastDay e duplicatesInARow stavano nel documento dell'album.
    const legacy = albumSnapshots[ALBUMS.findIndex((album) => album.id === 'undici')]?.data();
    const previous = stateSnapshot.exists() ? stateSnapshot.data() : legacy ?? {};
    if (previous.lastDay === day) return null;
    const duplicatesInARow = Number(previous.duplicatesInARow) || 0;

    const counts: AlbumCounts = {};
    ALBUMS.forEach((album, index) => { counts[album.id] = { ...((albumSnapshots[index].data()?.counts as Record<string, number> | undefined) ?? {}) }; });

    const guaranteeNew = duplicatesInARow >= MAX_DUPLICATES_IN_A_ROW;
    const missingIn = (album: Album) => album.cards.filter((card) => !counts[album.id][card.id]);
    const withMissing = ALBUMS.filter((album) => missingIn(album).length > 0);
    const albumPool = guaranteeNew && withMissing.length > 0 ? withMissing : ALBUMS;
    const album = albumPool[Math.floor(Math.random() * albumPool.length)];
    const missing = missingIn(album);
    const card = pickWeighted(guaranteeNew && missing.length > 0 ? missing : album.cards);

    const duplicate = (counts[album.id][card.id] ?? 0) > 0;
    const ownedBefore = ownedCount(counts[album.id], album);
    counts[album.id][card.id] = (counts[album.id][card.id] ?? 0) + 1;
    const ownedAfter = ownedCount(counts[album.id], album);
    let xpAwarded = duplicate ? DUPLICATE_XP[card.rarity] : 0;

    // Il numero di figurine diverse non scende mai e sale di 1 alla volta: ogni soglia scatta una sola volta.
    const prizeKind = duplicate ? null : ownedAfter === album.cards.length ? 'complete' : ownedBefore < halfOf(album) && ownedAfter >= halfOf(album) ? 'half' : null;
    let prize: AlbumPrize | null = null;
    if (prizeKind) {
      const gameState = gameStateSnapshot.exists() ? gameStateSnapshot.data() : {};
      const currentFifty = Math.max(0, Math.min(MAX_HINTS, Number(gameState.fiftyFifty) || 0));
      const currentReveal = Math.max(0, Math.min(MAX_HINTS, Number(gameState.revealAnswer) || 0));
      const want = PRIZE_HINTS[prizeKind];
      const fiftyFifty = Math.min(want, MAX_HINTS - currentFifty);
      const revealAnswer = Math.min(want, MAX_HINTS - currentReveal);
      const prizeXp = (2 * want - fiftyFifty - revealAnswer) * XP_PER_LOST_HINT;
      prize = { kind: prizeKind, fiftyFifty, revealAnswer, xp: prizeXp };
      xpAwarded += prizeXp;
      if (fiftyFifty + revealAnswer > 0) {
        transaction.set(gameStateRef, { fiftyFifty: currentFifty + fiftyFifty, revealAnswer: currentReveal + revealAnswer, updatedAt: serverTimestamp() }, { merge: true });
      }
    }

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

    transaction.set(collectionDoc(uid, album.id), { counts: counts[album.id], updatedAt: serverTimestamp() });
    transaction.set(stateRef, { lastDay: day, duplicatesInARow: duplicate ? duplicatesInARow + 1 : 0, updatedAt: serverTimestamp() });
    return { album, card, duplicate, xpAwarded: duplicate ? xpAwarded : 0, owned: ownedAfter, prize };
  });
}

export function subscribeAlbums(uid: string, onValue: (counts: AlbumCounts, avatar: AvatarChoice) => void, onError?: (error: Error) => void) {
  return onSnapshot(collection(db, 'users', uid, 'collections'), (snapshot) => {
    const result: AlbumCounts = {};
    let avatar: AvatarChoice = 'none';
    snapshot.docs.forEach((item) => {
      if (item.id === 'state') return;
      if (item.id === 'avatar') {
        const choice = item.data().choice;
        if (choice === 'undici' || choice === 'paesi' || choice === 'tornei') avatar = choice;
        return;
      }
      result[item.id] = (item.data().counts as Record<string, number> | undefined) ?? {};
    });
    onValue(result, avatar);
  }, onError);
}

/** Avatar scelto dal giocatore: users/{uid}/collections/avatar = { choice, updatedAt }. */
export async function setAvatarChoice(uid: string, choice: AvatarChoice): Promise<void> {
  await setDoc(collectionDoc(uid, 'avatar'), { choice, updatedAt: serverTimestamp() });
}

/** Un album è completo quando ogni figurina è posseduta almeno una volta. */
export const isAlbumComplete = (counts: AlbumCounts, album: Album) => ownedCount(counts[album.id], album) === album.cards.length;
