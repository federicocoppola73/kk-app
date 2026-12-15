import { deleteUser, EmailAuthProvider, reauthenticateWithCredential, type User } from 'firebase/auth';
import { collection, doc, getDoc, getDocs, query, updateDoc, where, writeBatch, type DocumentReference } from 'firebase/firestore';
import { auth, db } from './firebase';
import { getAppleCredential, getGoogleCredential } from './socialAuth';
import { getPeriod } from './tournaments';

/**
 * Eliminazione dell'account e di tutti i dati collegati (richiesta dagli store).
 *
 * Ordine (importante): 1) nuova autenticazione, 2) dati secondari (risultati, bonus, tornei, duelli),
 * 3) profilo + classifica + nickname riservato nella stessa scrittura, 4) utente Firebase Authentication.
 * I dati si cancellano mentre l'utente è ancora autenticato, perché le regole Firestore lo richiedono.
 */

export type AccountKind = 'guest' | 'password' | 'google' | 'apple';

export const DELETED_PLAYER_NAME = 'Account eliminato';

export function accountKind(user: User): AccountKind {
  if (user.isAnonymous) return 'guest';
  const providers = user.providerData.map((p) => p.providerId);
  if (providers.includes('password')) return 'password';
  if (providers.includes('google.com')) return 'google';
  if (providers.includes('apple.com')) return 'apple';
  return 'password';
}

/** Lancia 'delete-cancelled' se l'utente chiude la finestra di Google o Apple. */
async function reauthenticate(user: User, kind: AccountKind, password: string): Promise<void> {
  if (kind === 'guest') return;
  if (kind === 'password') {
    if (!user.email || !password) throw new Error('delete-password-required');
    await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, password));
    return;
  }
  const credential = kind === 'google' ? await getGoogleCredential() : await getAppleCredential();
  if (!credential) throw new Error('delete-cancelled');
  await reauthenticateWithCredential(user, credential);
}

async function commitDeletes(refs: DocumentReference[]): Promise<void> {
  for (let i = 0; i < refs.length; i += 400) {
    const batch = writeBatch(db);
    refs.slice(i, i + 400).forEach((ref) => batch.delete(ref));
    await batch.commit();
  }
}

/** Identificativi di tutti i tornei (weekend e settimana) possibili dalla creazione del profilo a oggi. */
function tournamentPeriodIds(createdAt: Date): string[] {
  const ids = new Set<string>();
  const now = new Date();
  const cursor = new Date(createdAt.getFullYear(), createdAt.getMonth(), createdAt.getDate() - 7);
  for (let i = 0; i < 200 && cursor.getTime() <= now.getTime() + 7 * 86400000; i += 1) {
    ids.add(getPeriod('week', cursor).id);
    ids.add(getPeriod('weekend', cursor).id);
    cursor.setDate(cursor.getDate() + 7);
  }
  ids.add(getPeriod('week', now).id);
  ids.add(getPeriod('weekend', now).id);
  return [...ids];
}

async function deleteAccountData(uid: string): Promise<void> {
  const profileRef = doc(db, 'users', uid);
  const profileSnapshot = await getDoc(profileRef);
  const profile = profileSnapshot.exists() ? profileSnapshot.data() : null;
  const createdAtRaw = profile?.createdAt as { toDate?: () => Date } | undefined;
  const createdAt = typeof createdAtRaw?.toDate === 'function' ? createdAtRaw.toDate() : new Date(Date.now() - 2 * 365 * 86400000);

  // 1) Duelli: quelli non conclusi si cancellano; in quelli conclusi il nome resta anonimo per l'altro giocatore.
  const duels = await getDocs(query(collection(db, 'duels'), where('participants', 'array-contains', uid)));
  const duelDeletes: DocumentReference[] = [];
  for (const duel of duels.docs) {
    const data = duel.data();
    if (data.status === 'finished') {
      const patch = data.challengerUid === uid
        ? { challengerNick: DELETED_PLAYER_NAME, challengerCountry: null }
        : { opponentNick: DELETED_PLAYER_NAME };
      await updateDoc(duel.ref, patch);
    } else {
      duelDeletes.push(duel.ref);
    }
  }
  await commitDeletes(duelDeletes);

  // 2) Tornei, risultati, bonus e stato di gioco.
  await commitDeletes(tournamentPeriodIds(createdAt).map((id) => doc(db, 'tournaments', id, 'entries', uid)));
  const [results, bonuses, devices, badges] = await Promise.all([
    getDocs(collection(db, 'users', uid, 'results')),
    getDocs(collection(db, 'users', uid, 'bonuses')),
    getDocs(collection(db, 'users', uid, 'devices')),
    getDocs(collection(db, 'users', uid, 'badges')),
  ]);
  await commitDeletes([
    ...results.docs.map((d) => d.ref),
    ...bonuses.docs.map((d) => d.ref),
    ...devices.docs.map((d) => d.ref),
    ...badges.docs.map((d) => d.ref),
    doc(db, 'users', uid, 'gameState', 'main'),
    ...['state', 'avatar', 'undici', 'paesi', 'tornei'].map((id) => doc(db, 'users', uid, 'collections', id)),
  ]);

  // 3) Profilo, classifica e nickname riservato: una sola scrittura atomica.
  const last = writeBatch(db);
  last.delete(profileRef);
  last.delete(doc(db, 'leaderboard', uid));
  const nicknameKey = typeof profile?.nicknameKey === 'string' ? profile.nicknameKey : null;
  if (nicknameKey) last.delete(doc(db, 'nicknames', nicknameKey));
  await last.commit();
}

export async function deleteMyAccount(password = ''): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('delete-no-user');
  await reauthenticate(user, accountKind(user), password);
  await deleteAccountData(user.uid);
  await deleteUser(user);
}
