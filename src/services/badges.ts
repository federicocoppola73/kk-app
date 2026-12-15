import { collection, doc, getDoc, getDocs, limit, onSnapshot, query, serverTimestamp, setDoc, where, type QueryConstraint } from 'firebase/firestore';
import { Share } from 'react-native';
import * as Sharing from 'expo-sharing';
import { db } from './firebase';
import { countMyDuelWins } from './duels';
import { ALBUMS } from '../data/collections';
import { BADGE_IDS, COACH_ROUNDS_TO_PLAY, DUELS_TO_WIN, SHARE_URL, STREAK_DAYS, type BadgeId } from '../data/badges';
import { badgesCopy } from '../i18n/badgesCopy';
import type { SupportedLocale } from '../i18n/locales';
import { ownedCount } from './collections';

/** badgeId -> millisecondi dello sblocco (0 se la data del server non è ancora arrivata). */
export type UnlockedBadges = Partial<Record<BadgeId, number>>;

// users/{uid}/badges/{badgeId} = { unlockedAt }: un documento per badge, scritto una sola volta (vedi firestore.rules).
const badgeDoc = (uid: string, id: BadgeId) => doc(db, 'users', uid, 'badges', id);
const isBadgeId = (value: string): value is BadgeId => (BADGE_IDS as readonly string[]).includes(value);

export function subscribeBadges(uid: string, onValue: (badges: UnlockedBadges) => void, onError?: (error: Error) => void) {
  return onSnapshot(collection(db, 'users', uid, 'badges'), (snapshot) => {
    const result: UnlockedBadges = {};
    snapshot.docs.forEach((item) => {
      if (!isBadgeId(item.id)) return;
      const at = item.data().unlockedAt as { toMillis?: () => number } | null | undefined;
      result[item.id] = typeof at?.toMillis === 'function' ? at.toMillis() : 0;
    });
    onValue(result);
  }, onError);
}

const hasAnyResult = async (uid: string, ...constraints: QueryConstraint[]): Promise<boolean> =>
  !(await getDocs(query(collection(db, 'users', uid, 'results'), ...constraints, limit(1)))).empty;

/** Valuta solo i badge ancora da sbloccare. Ogni controllo è una lettura leggera (limit 1, 5 o un documento). */
async function isEarned(uid: string, id: BadgeId): Promise<boolean> {
  switch (id) {
    case 'kickoff':
      return hasAnyResult(uid);
    case 'sharpshooter':
      return hasAnyResult(uid, where('correctAnswers', '==', 10));
    case 'streak7': {
      // Il giorno della serie giornaliera arriva a 7 e poi riparte: si controlla subito dopo il premio del giorno.
      const state = await getDoc(doc(db, 'users', uid, 'gameState', 'main'));
      return (Number(state.data()?.dailyStreakDay) || 0) >= STREAK_DAYS;
    }
    case 'mister': {
      const coachRounds = await getDocs(query(collection(db, 'users', uid, 'results'), where('mode', '==', 'coach'), limit(COACH_ROUNDS_TO_PLAY)));
      return coachRounds.size >= COACH_ROUNDS_TO_PLAY;
    }
    case 'duelist':
      return (await countMyDuelWins(uid)) >= DUELS_TO_WIN;
    case 'collector': {
      const albums = await getDocs(collection(db, 'users', uid, 'collections'));
      return albums.docs.some((item) => {
        const album = ALBUMS.find((candidate) => candidate.id === item.id);
        return !!album && ownedCount(item.data().counts as Record<string, number> | undefined, album) === album.cards.length;
      });
    }
  }
}

let checking = false;
let recheck = false;

/**
 * Sblocca i badge guadagnati e restituisce quelli nuovi (per mostrare la finestra di festa).
 * Flusso lato app come premio giornaliero e figurine: non è anti-cheat. Una chiamata alla volta:
 * se ne arriva un'altra mentre il controllo è in corso, il controllo riparte appena finisce, così nessun traguardo si perde.
 */
export async function checkBadges(uid: string): Promise<BadgeId[]> {
  if (checking) {
    recheck = true;
    return [];
  }
  checking = true;
  const unlocked: BadgeId[] = [];
  try {
    do {
      recheck = false;
      const existing = new Set((await getDocs(collection(db, 'users', uid, 'badges'))).docs.map((item) => item.id));
      for (const id of BADGE_IDS) {
        if (existing.has(id)) continue;
        try {
          if (!(await isEarned(uid, id))) continue;
          await setDoc(badgeDoc(uid, id), { unlockedAt: serverTimestamp() });
          unlocked.push(id);
        } catch (error) {
          console.warn(`Unable to check badge ${id}:`, error);
        }
      }
    } while (recheck);
    return unlocked;
  } finally {
    checking = false;
  }
}

/** Condivide la scheda del badge come immagine PNG con il menu del telefono. Se la condivisione di file non è disponibile, ripiega sul testo. */
export async function shareBadgeImage(uri: string, id: BadgeId, locale: SupportedLocale): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) {
    await shareBadge(id, locale);
    return;
  }
  await Sharing.shareAsync(uri, { mimeType: 'image/png', UTI: 'public.png', dialogTitle: badgesCopy(locale).share });
}

/** Condivide solo testo e link con il menu del telefono (ripiego se la scheda non si può creare). */
export async function shareBadge(id: BadgeId, locale: SupportedLocale): Promise<void> {
  const t = badgesCopy(locale);
  const message = t.shareMessage.replace('{badge}', t.badges[id].name).replace('{link}', SHARE_URL);
  try {
    await Share.share({ message });
  } catch (error) {
    console.warn('Unable to share the badge:', error);
  }
}
