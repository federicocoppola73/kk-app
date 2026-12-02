/** Regole dei duelli (tenerle allineate con src/services/duels.ts e firestore.rules). */
export const DUEL_STAKES = [20, 30, 40, 50];

export type DuelDoc = {
  status?: string;
  winner?: string | null;
  stake?: number;
  challengerUid?: string;
  opponentUid?: string | null;
  xpSettled?: boolean;
};

export type DuelXpPlan = { winnerUid: string; loserUid: string; stake: number } | 'no-transfer';

/** Chi vince e chi perde la posta. Pareggio, duello non concluso o dati incoerenti: nessun trasferimento. */
export function planDuelXp(duel: DuelDoc): DuelXpPlan {
  if (duel.status !== 'finished') return 'no-transfer';
  const { challengerUid, opponentUid, stake } = duel;
  if (!challengerUid || !opponentUid || challengerUid === opponentUid) return 'no-transfer';
  if (typeof stake !== 'number' || !DUEL_STAKES.includes(stake)) return 'no-transfer';
  if (duel.winner === 'challenger') return { winnerUid: challengerUid, loserUid: opponentUid, stake };
  if (duel.winner === 'opponent') return { winnerUid: opponentUid, loserUid: challengerUid, stake };
  return 'no-transfer';
}

/** Il vincitore guadagna sempre l'intera posta; il perdente perde la posta, ma non scende sotto zero. */
export function applyDuelXp(winnerXp: number, loserXp: number | null, stake: number) {
  const lost = loserXp === null ? 0 : Math.min(stake, Math.max(0, loserXp));
  return { winnerXp: Math.max(0, winnerXp) + stake, loserXp: loserXp === null ? null : Math.max(0, loserXp) - lost, lost };
}

/** Tempo massimo per finire un round già aperto (le regole di Firestore concedono comunque fino a 30 minuti oltre la scadenza). */
export const ROUND_LIMIT_MS = 30 * 60 * 1000;

export type StartedDuel = DuelDoc & { opponentResult?: unknown; opponentStartedMs?: number | null };

/** Una sfida aperta dall'avversario e non finita entro 30 minuti: sconfitta d'ufficio per lui. */
export function isAbandoned(duel: StartedDuel, nowMs: number): boolean {
  return duel.status === 'pending'
    && !duel.opponentResult
    && typeof duel.opponentStartedMs === 'number'
    && nowMs - duel.opponentStartedMs >= ROUND_LIMIT_MS;
}
