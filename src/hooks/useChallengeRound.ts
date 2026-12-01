import { useCallback, useEffect, useState } from 'react';
import { conditionText, meetsCondition, type DailyTemplate } from '../data/challengeCatalog';
import type { SupportedLocale } from '../i18n/locales';
import { claimBonus } from '../services/bonuses';
import { dailyBonusId } from '../services/dailyChallenge';
import { getRoundHints, resetRoundHints } from '../services/quizHints';

type State = null | 'success' | 'failed';

const TEXT = {
  it: { ok: (xp: number) => `Sfida del giorno superata! +${xp} XP`, ko: (need: string) => `Sfida del giorno non superata. Serviva: ${need}. Riprova!` },
  en: { ok: (xp: number) => `Daily challenge completed! +${xp} XP`, ko: (need: string) => `Daily challenge failed. Needed: ${need}. Try again!` },
  es: { ok: (xp: number) => `¡Reto del día superado! +${xp} XP`, ko: (need: string) => `Reto del día no superado. Hacía falta: ${need}. ¡Inténtalo de nuevo!` },
  fr: { ok: (xp: number) => `Défi du jour réussi ! +${xp} XP`, ko: (need: string) => `Défi du jour manqué. Il fallait : ${need}. Réessaie !` },
  de: { ok: (xp: number) => `Tages-Challenge geschafft! +${xp} XP`, ko: (need: string) => `Tages-Challenge verfehlt. Nötig: ${need}. Versuch es nochmal!` },
} as const;

/**
 * Shared by the four quiz screens. When the round is the daily challenge, it checks the condition after the
 * result has been saved and claims the one-time bonus (once per day). Also resets the hint counter for each round.
 */
export function useChallengeRound(daily: DailyTemplate | null, locale: SupportedLocale) {
  const [active, setActive] = useState(daily !== null);
  const [state, setState] = useState<State>(null);

  useEffect(() => { resetRoundHints(); }, []);

  const settle = useCallback(async (uid: string, round: { correctAnswers: number; points: number }) => {
    if (!active || !daily) return;
    if (!meetsCondition(daily.condition, { ...round, hintsUsed: getRoundHints() })) { setState('failed'); return; }
    try {
      await claimBonus(uid, dailyBonusId(), 'daily', daily.rewardXp);
      setState('success');
    } catch (error) {
      console.warn('Unable to claim the daily challenge bonus:', error);
      setState(null);
    }
  }, [active, daily]);

  /** Call when a new round starts. A completed challenge is over; a failed one can be retried. */
  const reset = useCallback(() => {
    resetRoundHints();
    if (state === 'success') setActive(false);
    setState(null);
  }, [state]);

  const banner = !daily || !active || state === null
    ? null
    : state === 'success'
      ? { ok: true, text: TEXT[locale].ok(daily.rewardXp) }
      : { ok: false, text: TEXT[locale].ko(conditionText(daily.condition, locale)) };

  return { settle, reset, banner, bonusXp: state === 'success' && daily ? daily.rewardXp : 0 };
}
