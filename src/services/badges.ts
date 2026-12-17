import { collection, doc, getCountFromServer, getDoc, getDocs, limit, onSnapshot, query, serverTimestamp, setDoc, where } from 'firebase/firestore';
import { Share } from 'react-native';
import * as Sharing from 'expo-sharing';
import { db } from './firebase';
import { countMyDuelWins } from './duels';
import { ownedCount } from './collections';
import { ALBUMS } from '../data/collections';
import { BADGES, BADGE_IDS, MODE_BADGES, SHARE_URL, STREAK_DAYS, badgeById, levelForCount, maxLevel, type BadgeDef, type BadgeId, type BadgeUnlock } from '../data/badges';
import { badgeTierLabel, badgesCopy } from '../i18n/badgesCopy';
import type { SupportedLocale } from '../i18n/locales';

/** badgeId -> livello raggiunto (1 per i badge singoli, da 1 a 3 per quelli a livelli). */
export type UnlockedBadges = Partial<Record<BadgeId, number>>;

// users/{uid}/badges/{badgeId} = { level, unlockedAt }: un documento per badge; il livello può solo salire (vedi firestore.rules).
const badgeDoc = (uid: string, id: BadgeId) => doc(db, 'users', uid, 'badges', id);
const isBadgeId = (value: string): value is BadgeId => (BADGE_IDS as readonly string[]).includes(value);
const levelOf = (id: BadgeId, data: Record<string, unknown>): number => Math.max(1, Math.min(maxLevel(badgeById(id)), Math.floor(Number(data.level)) || 1));

export function subscribeBadges(uid: string, onValue: (badges: UnlockedBadges) => void, onError?: (error: Error) => void) {
  return onSnapshot(collection(db, 'users', uid, 'badges'), (snapshot) => {
    const result: UnlockedBadges = {};
    snapshot.docs.forEach((item) => {
      if (isBadgeId(item.id)) result[item.id] = levelOf(item.id, item.data());
    });
    onValue(result);
  }, onError);
}

const resultsCollection = (uid: string) => collection(db, 'users', uid, 'results');

/** Tornei chiusi nei primi tre posti: i premi li scrive la Cloud Function payTournamentPrizes in users/{uid}/bonuses/prize_<periodo>. */
async function podiumCount(uid: string, periodPrefix: 'weekend_' | 'week_'): Promise<number> {
  const prizes = await getDocs(query(collection(db, 'users', uid, 'bonuses'), where('kind', '==', 'tournament')));
  return prizes.docs.filter((item) => String(item.data().periodId ?? '').startsWith(periodPrefix)).length;
}

/** Livello (0 = non ancora) che i progressi del giocatore meritano per il badge. Ogni controllo è una lettura leggera. */
async function earnedLevel(uid: string, badge: BadgeDef): Promise<number> {
  switch (badge.id) {
    case 'kickoff':
      return (await getDocs(query(resultsCollection(uid), limit(1)))).empty ? 0 : 1;
    case 'streak7': {
      // Il giorno della serie giornaliera arriva a 7 e poi riparte: si controlla subito dopo il premio del giorno.
      const state = await getDoc(doc(db, 'users', uid, 'gameState', 'main'));
      return (Number(state.data()?.dailyStreakDay) || 0) >= STREAK_DAYS ? 1 : 0;
    }
    case 'sharpshooter': {
      const perfect = await getCountFromServer(query(resultsCollection(uid), where('correctAnswers', '==', 10)));
      return levelForCount(badge, perfect.data().count);
    }
    case 'scout':
    case 'president':
    case 'groundhopper':
    case 'detective':
    case 'mister':
    case 'cupking':
    case 'timekeeper':
    case 'historian': {
      // Una modalità per badge: conta i round completati in quella modalità.
      const rounds = await getCountFromServer(query(resultsCollection(uid), where('mode', '==', MODE_BADGES[badge.id])));
      return levelForCount(badge, rounds.data().count);
    }
    case 'weekendpodium':
    case 'weekpodium':
      return levelForCount(badge, await podiumCount(uid, badge.id === 'weekendpodium' ? 'weekend_' : 'week_'));
    case 'duelist':
      return levelForCount(badge, await countMyDuelWins(uid));
    case 'collector': {
      const albums = await getDocs(collection(db, 'users', uid, 'collections'));
      const complete = albums.docs.filter((item) => {
        const album = ALBUMS.find((candidate) => candidate.id === item.id);
        return !!album && ownedCount(item.data().counts as Record<string, number> | undefined, album) === album.cards.length;
      }).length;
      return levelForCount(badge, complete);
    }
  }
}

let checking = false;
let recheck = false;

/**
 * Sblocca i badge guadagnati e fa salire di livello quelli a livelli; restituisce le novità (per la finestra di festa).
 * Flusso lato app come premio giornaliero e figurine: non è anti-cheat. Una chiamata alla volta:
 * se ne arriva un'altra mentre il controllo è in corso, il controllo riparte appena finisce, così nessun traguardo si perde.
 */
export async function checkBadges(uid: string): Promise<BadgeUnlock[]> {
  if (checking) {
    recheck = true;
    return [];
  }
  checking = true;
  const news: BadgeUnlock[] = [];
  try {
    do {
      recheck = false;
      const existing = new Map<string, number>();
      (await getDocs(collection(db, 'users', uid, 'badges'))).docs.forEach((item) => {
        if (isBadgeId(item.id)) existing.set(item.id, levelOf(item.id, item.data()));
      });
      for (const badge of BADGES) {
        const current = existing.get(badge.id) ?? 0;
        if (current >= maxLevel(badge)) continue;
        try {
          const level = Math.min(maxLevel(badge), await earnedLevel(uid, badge));
          if (level <= current) continue;
          await setDoc(badgeDoc(uid, badge.id), { level, unlockedAt: serverTimestamp() });
          news.push({ id: badge.id, level });
        } catch (error) {
          console.warn(`Unable to check badge ${badge.id}:`, error);
        }
      }
    } while (recheck);
    return news;
  } finally {
    checking = false;
  }
}

/** Testo del messaggio di condivisione: nome del badge, con il livello per quelli a livelli. */
const shareText = (id: BadgeId, level: number, locale: SupportedLocale): string => {
  const t = badgesCopy(locale);
  const tier = badgeTierLabel(locale, id, level);
  return t.shareMessage.replace('{badge}', tier ? `${t.badges[id].name} (${tier})` : t.badges[id].name).replace('{link}', SHARE_URL);
};

/** Condivide la scheda del badge come immagine PNG con il menu del telefono. Se la condivisione di file non è disponibile, ripiega sul testo. */
export async function shareBadgeImage(uri: string, id: BadgeId, level: number, locale: SupportedLocale): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) {
    await shareBadge(id, level, locale);
    return;
  }
  await Sharing.shareAsync(uri, { mimeType: 'image/png', UTI: 'public.png', dialogTitle: badgesCopy(locale).share });
}

/** Condivide solo testo e link con il menu del telefono (ripiego se la scheda non si può creare). */
export async function shareBadge(id: BadgeId, level: number, locale: SupportedLocale): Promise<void> {
  try {
    await Share.share({ message: shareText(id, level, locale) });
  } catch (error) {
    console.warn('Unable to share the badge:', error);
  }
}
