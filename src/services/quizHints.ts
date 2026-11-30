import { doc, onSnapshot, runTransaction, serverTimestamp } from 'firebase/firestore';
import { auth, db } from './firebase';

export type HintKind = 'fiftyFifty' | 'revealAnswer';
export type HintInventory = { fiftyFifty: number; revealAnswer: number };

const MAX_HINTS = 5;
const inventoryRef = (uid: string) => doc(db, 'users', uid, 'gameState', 'main');

export function subscribeHintInventory(onValue: (value: HintInventory) => void, onError?: (error: Error) => void) {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    onValue({ fiftyFifty: 0, revealAnswer: 0 });
    return () => undefined;
  }
  return onSnapshot(inventoryRef(uid), (snapshot) => {
    const data = snapshot.data();
    onValue({
      fiftyFifty: Math.max(0, Math.min(MAX_HINTS, Number(data?.fiftyFifty) || 0)),
      revealAnswer: Math.max(0, Math.min(MAX_HINTS, Number(data?.revealAnswer) || 0)),
    });
  }, (error) => onError?.(error));
}

export async function consumeHint(kind: HintKind): Promise<boolean> {
  const uid = auth.currentUser?.uid;
  if (!uid) return false;
  return runTransaction(db, async (transaction) => {
    const ref = inventoryRef(uid);
    const snapshot = await transaction.get(ref);
    const current = Number(snapshot.data()?.[kind]) || 0;
    if (current <= 0) return false;
    transaction.set(ref, { [kind]: current - 1, updatedAt: serverTimestamp() }, { merge: true });
    return true;
  });
}

/** Client-side reward helper. Firestore rules restrict ownership and caps, but this is not a trusted anti-cheat system. */
export async function grantHint(kind: HintKind, amount = 1): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Authentication required');
  await runTransaction(db, async (transaction) => {
    const ref = inventoryRef(uid);
    const snapshot = await transaction.get(ref);
    const current = Number(snapshot.data()?.[kind]) || 0;
    const currentFifty = Number(snapshot.data()?.fiftyFifty) || 0;
    const currentReveal = Number(snapshot.data()?.revealAnswer) || 0;
    transaction.set(ref, {
      fiftyFifty: kind === 'fiftyFifty' ? Math.min(MAX_HINTS, currentFifty + Math.max(0, Math.floor(amount))) : currentFifty,
      revealAnswer: kind === 'revealAnswer' ? Math.min(MAX_HINTS, currentReveal + Math.max(0, Math.floor(amount))) : currentReveal,
      updatedAt: serverTimestamp(),
    }, { merge: true });
  });
}
