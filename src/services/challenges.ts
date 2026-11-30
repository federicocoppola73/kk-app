import { doc, onSnapshot } from 'firebase/firestore';
import { auth, db } from './firebase';

export type ChallengeProgress = {
  dailyDate: string | null;
  dailyCompleted: boolean;
  weekStart: string | null;
  weeklyCount: number;
  weeklyCompleted: boolean;
};

const emptyProgress: ChallengeProgress = {
  dailyDate: null,
  dailyCompleted: false,
  weekStart: null,
  weeklyCount: 0,
  weeklyCompleted: false,
};

export function subscribeChallengeProgress(
  onValue: (progress: ChallengeProgress) => void,
  onError?: (error: Error) => void,
) {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    onValue(emptyProgress);
    return () => undefined;
  }

  return onSnapshot(doc(db, 'users', uid, 'challengeState', 'current'), (snapshot) => {
    const data = snapshot.data();
    onValue({
      dailyDate: typeof data?.dailyDate === 'string' ? data.dailyDate : null,
      dailyCompleted: data?.dailyCompleted === true,
      weekStart: typeof data?.weekStart === 'string' ? data.weekStart : null,
      weeklyCount: Math.max(0, Math.min(5, Number(data?.weeklyCount) || 0)),
      weeklyCompleted: data?.weeklyCompleted === true,
    });
  }, (error) => onError?.(error));
}
