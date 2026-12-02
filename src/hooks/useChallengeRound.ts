import { createElement, useCallback, useEffect, useState, type ReactNode } from 'react';
import { DuelResultModal } from '../components/kk/DuelModals';
import { conditionText, meetsCondition, type DailyTemplate } from '../data/challengeCatalog';
import type { SupportedLocale } from '../i18n/locales';
import { claimBonus } from '../services/bonuses';
import { dailyBonusId } from '../services/dailyChallenge';
import { getRoundHints, resetRoundHints } from '../services/quizHints';
import { finishDuelAsOpponent, getMyIdentity, settleDuelRound, type DuelResult, type DuelRun, type DuelSettled } from '../services/duels';
import { auth } from '../services/firebase';

type State = null | 'success' | 'failed';

const DUEL_TEXT = {
  it: { user: (n: string) => `Sfida inviata a ${n}! Ha 24 ore per rispondere.`, random: 'Sfida creata! Il primo avversario che accetta la gioca. Ha 24 ore.', code: (c: string) => `Sfida creata! Codice: ${c}. Condividilo dal menu Duelli.`, win: 'Duello vinto!', loss: 'Duello perso.', draw: 'Duello pareggiato.', error: 'Risultato del duello non inviato. Riapri i Duelli per riprovare.' },
  en: { user: (n: string) => `Challenge sent to ${n}! They have 24 hours to reply.`, random: 'Challenge created! The first opponent who accepts plays it. They have 24 hours.', code: (c: string) => `Challenge created! Code: ${c}. Share it from the Duels menu.`, win: 'Duel won!', loss: 'Duel lost.', draw: 'Duel drawn.', error: 'Duel result not sent. Reopen Duels to try again.' },
  es: { user: (n: string) => `¡Reto enviado a ${n}! Tiene 24 horas para responder.`, random: '¡Reto creado! El primer rival que acepte lo juega. Tiene 24 horas.', code: (c: string) => `¡Reto creado! Código: ${c}. Compártelo desde el menú Duelos.`, win: '¡Duelo ganado!', loss: 'Duelo perdido.', draw: 'Duelo empatado.', error: 'Resultado del duelo no enviado. Vuelve a abrir Duelos para reintentar.' },
  fr: { user: (n: string) => `Défi envoyé à ${n} ! Il a 24 heures pour répondre.`, random: 'Défi créé ! Le premier adversaire qui accepte le joue. Il a 24 heures.', code: (c: string) => `Défi créé ! Code : ${c}. Partage-le depuis le menu Duels.`, win: 'Duel gagné !', loss: 'Duel perdu.', draw: 'Duel nul.', error: 'Résultat du duel non envoyé. Rouvre Duels pour réessayer.' },
  de: { user: (n: string) => `Herausforderung an ${n} gesendet! Er/sie hat 24 Stunden Zeit.`, random: 'Herausforderung erstellt! Der erste Gegner, der annimmt, spielt sie. 24 Stunden Zeit.', code: (c: string) => `Herausforderung erstellt! Code: ${c}. Teile ihn im Menü Duelle.`, win: 'Duell gewonnen!', loss: 'Duell verloren.', draw: 'Duell unentschieden.', error: 'Duellergebnis nicht gesendet. Öffne Duelle erneut, um es nochmal zu versuchen.' },
} as const;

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
export function useChallengeRound(daily: DailyTemplate | null, locale: SupportedLocale, duel: DuelRun | null = null) {
  const [active, setActive] = useState(daily !== null);
  const [state, setState] = useState<State>(null);
  const [duelActive, setDuelActive] = useState(duel !== null);
  const [duelResult, setDuelResult] = useState<DuelSettled | 'error' | null>(null);
  const [duelMine, setDuelMine] = useState<DuelResult | null>(null);
  const [duelModalOpen, setDuelModalOpen] = useState(false);

  useEffect(() => { resetRoundHints(); }, []);

  const settle = useCallback(async (uid: string, round: { correctAnswers: number; points: number }) => {
    if (duelActive && duel) {
      const mine = { correct: round.correctAnswers, points: round.points };
      setDuelMine(mine);
      try {
        const me = await getMyIdentity(uid, auth.currentUser?.displayName ?? 'Player');
        setDuelResult(await settleDuelRound(duel, me, mine));
      } catch (error) {
        console.warn('Unable to save the duel round:', error);
        setDuelResult('error');
      }
      setDuelModalOpen(true);
      return;
    }
    if (!active || !daily) return;
    if (!meetsCondition(daily.condition, { ...round, hintsUsed: getRoundHints() })) { setState('failed'); return; }
    try {
      await claimBonus(uid, dailyBonusId(), 'daily', daily.rewardXp);
      setState('success');
    } catch (error) {
      console.warn('Unable to claim the daily challenge bonus:', error);
      setState(null);
    }
  }, [active, daily, duel, duelActive]);

  /**
   * The player leaves a duel round without finishing it. For the one who answers the duel it is a forfeit,
   * registered right away (not only when the duel is opened again). The challenger has nothing to lose yet.
   */
  const forfeitDuel = useCallback(() => {
    const uid = auth.currentUser?.uid;
    if (!duelActive || !duel || duel.role !== 'respond' || duelMine !== null || !uid) return;
    finishDuelAsOpponent(duel.id, uid, { correct: 0, points: 0, forfeit: true }).catch((error) => console.warn('Unable to register the forfeit:', error));
  }, [duel, duelActive, duelMine]);

  /** Call when a new round starts. A completed challenge is over; a failed one can be retried. */
  const reset = useCallback(() => {
    resetRoundHints();
    // A duel is a single round: "play again" starts a normal one.
    setDuelActive(false);
    setDuelResult(null);
    setDuelModalOpen(false);
    if (state === 'success') setActive(false);
    setState(null);
  }, [state]);

  const duelText = DUEL_TEXT[locale];
  const duelBanner = duelResult === null ? null
    : duelResult === 'error' ? { ok: false, text: duelText.error }
    : duelResult.kind === 'created'
      ? { ok: true, text: duelResult.pool === 'user' ? duelText.user(duelResult.opponentNick ?? '') : duelResult.pool === 'random' ? duelText.random : duelText.code(duelResult.code) }
      : { ok: duelResult.outcome !== 'loss', text: duelResult.outcome === 'win' ? duelText.win : duelResult.outcome === 'loss' ? duelText.loss : duelText.draw };

  const banner = duelBanner ?? (!daily || !active || state === null
    ? null
    : state === 'success'
      ? { ok: true, text: TEXT[locale].ok(daily.rewardXp) }
      : { ok: false, text: TEXT[locale].ko(conditionText(daily.condition, locale)) });

  const overlay: ReactNode = duelModalOpen && duelResult !== null
    ? createElement(DuelResultModal, { result: duelResult, mine: duelMine, locale, onClose: () => setDuelModalOpen(false) })
    : null;

  return { settle, reset, forfeitDuel, banner, overlay, bonusXp: state === 'success' && daily ? daily.rewardXp : 0 };
}
