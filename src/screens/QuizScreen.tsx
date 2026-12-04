import React, { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { AnswerGrid, CareerTimeline, ClueHeader, CluePanel, DemoNotice, FeedbackCard, GhostButton, QuizFrame, QuizResult, SectionLabel } from '../components/kk/quiz';
import { kkCopy } from '../i18n/kkCopy';
import QuizCountdown from '../components/QuizCountdown';
import QuizHelpControls from '../components/QuizHelpControls';
import type { SupportedLocale } from '../i18n/locales';
import { translations } from '../i18n/translations';
import { useQuizExitConfirmation } from '../hooks/useQuizExitConfirmation';
import { auth } from '../services/firebase';
import { useChallengeRound } from '../hooks/useChallengeRound';
import { rand, withSeed } from '../utils/rng';
import type { DuelRun } from '../services/duels';
import type { DailyTemplate } from '../data/challengeCatalog';
import { getRoundHints } from '../services/quizHints';
import { calculateQuizXp, createQuizResultId, recordCompletedQuiz } from '../services/quizResults';
import { playerIdPlayers } from '../data/playerIdClues';
import { findPlayerIdItem, getPlayerIdPool } from '../services/footballData';
import { playerIdClues, type PlayerClueKey, type PlayerIdItem } from '../utils/playerIdFormat';
import { decodeRound, encodeRound } from '../utils/duelRound';
import { markSeen, pickUnseen } from '../services/seenItems';
import { PEOPLE_MIX, TIER_POINTS, difficultyBadge, fameTierOf } from '../utils/fameMix';

const ROUND_LENGTH = 10;
const REVEAL_INTERVAL_MS = 4000;
const POINTS_BY_CLUE = [200, 160, 120, 80, 40];

type QuizQuestion = { player: PlayerIdItem; options: PlayerIdItem[] };
type Props = { locale: SupportedLocale; onBack: () => void; daily?: DailyTemplate | null; duel?: DuelRun | null };

function shuffle<T>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/** Il gruppo fisso (20 giocatori), usato se i dati scaricati non ci sono ancora e per i vecchi duelli senza domande salvate. */
const FIXED_PLAYERS: PlayerIdItem[] = playerIdPlayers.map((player) => ({
  id: player.id, name: player.displayName, nationality: player.nationality, role: player.position,
  center: eraMidpoint(player.era), fixedClues: player.clues,
}));

/** Metà della carriera in anni ("1998–2015", "2003–present"), per confrontare le epoche. */
function eraMidpoint(era: string): number {
  const years = era.match(/\d{4}/g)?.map(Number) ?? [];
  if (years.length === 0) return new Date().getFullYear() - 10;
  const start = years[0];
  const end = /present|oggi|actual|heute|aujourd/i.test(era) ? new Date().getFullYear() : (years[1] ?? start);
  return (start + end) / 2;
}

function buildOptions(player: PlayerIdItem, pool: PlayerIdItem[]): PlayerIdItem[] {
  // Mai due giocatori con lo stesso nome tra le risposte.
  const candidates = pool.filter((candidate) => candidate.id !== player.id && candidate.name !== player.name);
  const selected: PlayerIdItem[] = [];
  // Mescola (seme condiviso nei duelli) e poi ordina per vicinanza di epoca: a parità resta l'ordine casuale.
  const closestInTime = (items: PlayerIdItem[]) =>
    shuffle(items).sort((a, b) => Math.abs(a.center - player.center) - Math.abs(b.center - player.center));
  const addFrom = (items: PlayerIdItem[]) => {
    for (const candidate of items) {
      if (selected.length === 5) break;
      if (!selected.some((item) => item.id === candidate.id)) selected.push(candidate);
    }
  };
  // Prima stessa nazionalità e periodo storico simile, poi stesso ruolo, poi il resto: sempre i più vicini nel tempo.
  addFrom(closestInTime(candidates.filter((candidate) => candidate.nationality === player.nationality)));
  addFrom(closestInTime(candidates.filter((candidate) => candidate.role === player.role)));
  addFrom(closestInTime(candidates));
  return shuffle([player, ...selected]);
}

function createRound(pool: PlayerIdItem[], track: boolean): QuizQuestion[] {
  // Con i giocatori scaricati si danno la precedenza ai mai visti (il gruppo fisso resta casuale, serve ai duelli con il solo seme).
  return (track ? pickUnseen('player', pool, ROUND_LENGTH, shuffle, { tierOf: fameTierOf(pool, (item) => item.links, (item) => item.activeTo), shares: PEOPLE_MIX }) : shuffle(pool).slice(0, ROUND_LENGTH)).map((player) => ({ player, options: buildOptions(player, pool) }));
}

const clueLabelKeys: Record<PlayerClueKey, 'playerClueNationality' | 'playerClueBirthplace' | 'playerClueRole' | 'playerClueEra' | 'playerClueFact'> = {
  nationality: 'playerClueNationality',
  birthplace: 'playerClueBirthplace',
  role: 'playerClueRole',
  era: 'playerClueEra',
  fact: 'playerClueFact',
};
const CLUE_ICONS: Record<PlayerClueKey, string> = { nationality: '🌍', birthplace: '📍', role: '⚽', era: '⏳', fact: '🏆' };

type Clue = { key: PlayerClueKey; icon: string; label: string; value: string };

function getClues(player: PlayerIdItem, t: typeof translations.en, locale: SupportedLocale): Clue[] {
  return playerIdClues(player, locale, new Date().getFullYear()).map((clue) => ({
    key: clue.key,
    icon: CLUE_ICONS[clue.key],
    // Per i giocatori scaricati l'ultimo indizio e' "carriera in numeri e premi"; il gruppo fisso ha il suo "record / curiosità".
    label: clue.key === 'fact' && !player.fixedClues ? t.playerClueCareer : t[clueLabelKeys[clue.key]],
    value: clue.value,
  }));
}

export default function QuizScreen({ locale, onBack, daily = null, duel = null }: Props) {
  const challenge = useChallengeRound(daily, locale, duel);
  const t = translations[locale];
  // Si sceglie una volta sola all'apertura. Duello: chi lo crea con i giocatori scaricati salva le domande esatte nel duello,
  // chi risponde le ricostruisce; un duello senza domande salvate si gioca con il gruppo fisso e il seme, come prima.
  const [pool] = useState<PlayerIdItem[]>(() => (duel?.role === 'respond' && !duel.round ? FIXED_PLAYERS : getPlayerIdPool() ?? FIXED_PLAYERS));
  const [questions, setQuestions] = useState<QuizQuestion[]>(() => {
    if (duel?.role === 'respond' && duel.round) {
      const fromRound = decodeRound(duel.round, findPlayerIdItem);
      if (fromRound) {
        markSeen('player', fromRound.map((q) => q.player.id));
        return fromRound;
      }
    }
    const round = duel ? withSeed(duel.seed, () => createRound(pool, pool !== FIXED_PLAYERS)) : createRound(pool, pool !== FIXED_PLAYERS);
    if (duel?.role === 'create' && round.length === ROUND_LENGTH && round.every((q) => q.player.id.startsWith('wd-'))) {
      duel.round = encodeRound(round);
    }
    return round;
  });
  const [questionIndex, setQuestionIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [hiddenOptionIds, setHiddenOptionIds] = useState<string[]>([]);
  const [correctCount, setCorrectCount] = useState(0);
  const [totalPoints, setTotalPoints] = useState(0);
  const [showResult, setShowResult] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [saveReason, setSaveReason] = useState('');
  const handleBack = useQuizExitConfirmation(locale, showResult, () => { challenge.forfeitDuel(); onBack(); });
  const resultIdRef = useRef<string | null>(null);
  const [revealStage, setRevealStage] = useState(0);
  const [countdownKey, setCountdownKey] = useState(0);
  const [countdownActive, setCountdownActive] = useState(true);

  useEffect(() => {
    if (!showResult) return;
    setSaveFailed(false);

    const user = auth.currentUser;
    if (!user) {
      console.warn('Quiz result was not saved because no authenticated user is available.');
      setSaveFailed(true);
      setSaveReason('no-user');
      return;
    }

    const resultId = resultIdRef.current ?? createQuizResultId(user.uid);
    resultIdRef.current = resultId;

    void recordCompletedQuiz(user.uid, resultId, {
      mode: 'player',
      points: totalPoints,
      correctAnswers: correctCount,
      totalQuestions: ROUND_LENGTH,
      hintsUsed: getRoundHints(),
    }).then(() => challenge.settle(user.uid, { correctAnswers: correctCount, points: totalPoints }))
    .catch((error) => {
      console.warn('Unable to save completed quiz result:', error);
      setSaveFailed(true);
      setSaveReason(String((error as { code?: string; message?: string })?.code ?? (error as Error)?.message ?? error));
    });
  }, [showResult, totalPoints, correctCount]);


  const question = questions[questionIndex];
  const isCorrect = selectedAnswer === question.player.id;
  const progress = ((questionIndex + 1) / ROUND_LENGTH) * 100;
  // I giocatori poco noti o di altri tempi valgono di piu'; il gruppo fisso (senza dato) resta ai punti base.
  const tier = question && question.player.links !== undefined ? fameTierOf(pool, (item) => item.links, (item) => item.activeTo)(question.player) : undefined;
  const tierMultiplier = tier !== undefined ? TIER_POINTS[tier] : 1;
  const pointsAvailable = Math.round(POINTS_BY_CLUE[revealStage] * tierMultiplier);
  const clues = getClues(question.player, t, locale);
  const visibleClues = clues;

  useEffect(() => {
    if (countdownActive || selectedAnswer !== null || showResult || revealStage >= POINTS_BY_CLUE.length - 1) return;
    const timeout = setTimeout(() => setRevealStage((stage) => Math.min(stage + 1, 4)), REVEAL_INTERVAL_MS);
    return () => clearTimeout(timeout);
  }, [questionIndex, selectedAnswer, showResult, revealStage, countdownActive]);

  const restart = () => {
    setCountdownActive(true);
    setCountdownKey((value) => value + 1);
    setQuestions(createRound(pool, pool !== FIXED_PLAYERS));
    resultIdRef.current = null;
    challenge.reset();
    setQuestionIndex(0);
    setSelectedAnswer(null);
    setHiddenOptionIds([]);
    setCorrectCount(0);
    setTotalPoints(0);
    setShowResult(false);
    setRevealStage(0);
  };

  const continueRound = () => {
    if (selectedAnswer === null) return;
    if (isCorrect) {
      setCorrectCount((value) => value + 1);
      setTotalPoints((value) => value + pointsAvailable);
    }
    if (questionIndex === ROUND_LENGTH - 1) {
      setShowResult(true);
      return;
    }
    setQuestionIndex((value) => value + 1);
    setSelectedAnswer(null);
    setHiddenOptionIds([]);
    setRevealStage(0);
  };

  return (
    <>
      <QuizFrame kind="player" onBack={handleBack} points={totalPoints} index={questionIndex} total={ROUND_LENGTH} question={t.playerQuestionPrompt} hideBody={showResult} footer={!showResult && selectedAnswer !== null ? (
        <FeedbackCard correct={isCorrect} title={isCorrect ? t.correct : t.incorrect} detail={isCorrect ? `+${pointsAvailable} ${t.pointsLabel}` : `${t.correctWas} ${question.player.name}`} buttonLabel={questionIndex === ROUND_LENGTH - 1 ? t.seeResults : t.continue} onContinue={continueRound} />
      ) : null}>
        {!showResult ? (
          <>
            <ClueHeader left={`${t.playerClueCounter} ${revealStage + 1} / 5`} points={pointsAvailable} pointsLabel={t.pointsAvailable} difficulty={difficultyBadge(tier, kkCopy[locale])} />
            <CluePanel clues={visibleClues.map((clue, index) => ({ key: clue.label, icon: clue.icon, label: clue.label, value: clue.value, revealed: index <= revealStage }))} />
            {selectedAnswer === null && revealStage < 4 ? <GhostButton label={t.revealNextClue} onPress={() => setRevealStage((stage) => Math.min(stage + 1, 4))} /> : null}
            <SectionLabel text={t.selectAnswer} />
            <QuizHelpControls key={questionIndex} locale={locale} optionIds={question.options.map((answer) => answer.id)} correctAnswerId={question.player.id} disabled={selectedAnswer !== null} onFiftyFifty={setHiddenOptionIds} onRevealAnswer={setSelectedAnswer} />
            <View style={{ height: 10 }} />
            <AnswerGrid answers={question.options.filter((answer) => !hiddenOptionIds.includes(answer.id)).map((answer) => ({ id: answer.id, label: answer.name }))} selectedId={selectedAnswer} correctId={question.player.id} onSelect={setSelectedAnswer} />
          </>
        ) : (
          <QuizResult locale={locale} overlay={challenge.overlay} bonus={challenge.banner} saveFailedText={saveFailed ? `${kkCopy[locale].saveFailed} (${saveReason})` : null} title={t.resultTitle} scoreLabel={t.resultScore} correct={correctCount} total={ROUND_LENGTH} points={totalPoints} pointsLabel={t.pointsLabel} xp={calculateQuizXp(correctCount)} correctLabel={t.correctAnswers} playAgainLabel={t.playAgain} homeLabel={t.backHome} onPlayAgain={restart} onHome={handleBack} />
        )}
        {!showResult ? <DemoNotice text={t.playerDemoNotice} /> : null}
      </QuizFrame>
      <QuizCountdown key={countdownKey} locale={locale} onComplete={() => setCountdownActive(false)} />
    </>
  );
}
