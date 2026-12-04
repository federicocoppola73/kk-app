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
import { careerPlayers } from '../data/careerPaths';
import { coachPaths } from '../data/coachPaths';
import { COACH_ID_PREFIX, PLAYER_ID_PREFIX, findPathEntry, getCoachData, getFootballData } from '../services/footballData';
import { decodeRound, encodeRound } from '../utils/duelRound';
import { markSeen, pickUnseen, type SeenMode } from '../services/seenItems';
import { PEOPLE_MIX, TIER_POINTS, difficultyBadge, fameTierOf } from '../utils/fameMix';
import { selectPlayers, toPathEntry } from '../utils/footballFormat';

const ROUND_LENGTH = 10;
const REVEAL_INTERVAL_MS = 4000;
const POINTS = [200, 160, 120, 80, 40];

type PathClub = { name: string; flag: string; from: number; to: number | null; loan?: boolean; national?: boolean };
/** A player or a coach with the list of teams, in order. The field is called `player` in the questions for both. */
type PathEntry = { id: string; name: string; clubs: PathClub[]; links?: number; endYear?: number | null };
type Question = { player: PathEntry; options: PathEntry[] };
type Props = { locale: SupportedLocale; onBack: () => void; daily?: DailyTemplate | null; duel?: DuelRun | null; /** 'coach' plays Coach Path with the coaches' careers. */ variant?: 'player' | 'coach' };

const COACH_TEXT = {
  it: { prompt: 'Quale allenatore ha questo percorso in panchina?', counter: 'SQUADRE RIVELATE', national: 'NAZIONALE' },
  en: { prompt: 'Which coach has this managerial career?', counter: 'TEAMS REVEALED', national: 'NATIONAL' },
  es: { prompt: '¿Qué entrenador tiene esta trayectoria?', counter: 'EQUIPOS REVELADOS', national: 'SELECCIÓN' },
  fr: { prompt: 'Quel entraîneur a ce parcours ?', counter: 'ÉQUIPES RÉVÉLÉES', national: 'ÉQUIPE NAT.' },
  de: { prompt: 'Welcher Trainer hat diese Laufbahn?', counter: 'TEAMS AUFGEDECKT', national: 'NATIONALTEAM' },
} as const;

const yearsText = (club: PathClub) => (club.to === null ? `${club.from}–` : club.to === club.from ? `${club.from}` : `${club.from}–${club.to}`);

function shuffle<T>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function similarity(a: PathEntry, b: PathEntry): number {
  const aClubs = new Set(a.clubs.map((club) => club.name));
  return b.clubs.reduce((score, club) => score + (aClubs.has(club.name) ? 1 : 0), 0);
}

/** Dal database scaricato (giocatori o allenatori) quelli noti e con almeno 3 club; null se non e' ancora disponibile. */
function downloadedPool(coach: boolean): PathEntry[] | null {
  const data = coach ? getCoachData() : getFootballData();
  if (!data) return null;
  const prefix = coach ? COACH_ID_PREFIX : PLAYER_ID_PREFIX;
  // Gli allenatori hanno meno pagine Wikipedia dei giocatori: soglia piu' bassa. Le soglie sono basse perche' i giri sono misti (vedi fameMix): i meno noti sono solo una parte di ogni giro.
  const pool = selectPlayers(data.players, { minLinks: coach ? 15 : 35, minClubs: 3 }).map((p) => toPathEntry(p, prefix));
  return pool.length >= 100 ? pool : null;
}

function createRound(pool: PathEntry[], seenMode: SeenMode | null): Question[] {
  // Con i dati scaricati si danno la precedenza ai mai visti (il gruppo fisso resta casuale, serve ai duelli con il solo seme).
  return (seenMode ? pickUnseen(seenMode, pool, ROUND_LENGTH, shuffle, { tierOf: fameTierOf(pool, (entry) => entry.links, (entry) => entry.endYear), shares: PEOPLE_MIX }) : shuffle(pool).slice(0, ROUND_LENGTH)).map((player) => {
    // Due giocatori con lo stesso nome non devono comparire insieme tra le risposte.
    const candidates = pool.filter((candidate) => candidate.id !== player.id && candidate.name !== player.name)
      .map((candidate) => ({ candidate, score: similarity(player, candidate) }))
      .sort((a, b) => b.score - a.score);
    const top = candidates.slice(0, Math.min(10, candidates.length));
    const distractors = shuffle(top).slice(0, 5).map((item) => item.candidate);
    return { player, options: shuffle([player, ...distractors]) };
  });
}

export default function CareerQuizScreen({ locale, onBack, daily = null, duel = null, variant = 'player' }: Props) {
  const isCoach = variant === 'coach';
  // Si sceglie una volta sola all'apertura: filtrare migliaia di giocatori a ogni aggiornamento dello schermo sarebbe inutile.
  // Duello: chi lo crea gioca con i giocatori scaricati (se li ha) e salva le domande esatte nel duello; chi risponde le ricostruisce.
  // Un duello senza domande salvate (vecchio o creato senza dati) si gioca con il gruppo fisso e il seme, come prima.
  const [pool] = useState<PathEntry[]>(() => {
    const fixed = isCoach ? coachPaths : careerPlayers;
    if (duel?.role === 'respond' && !duel.round) return fixed;
    return downloadedPool(isCoach) || fixed;
  });
  const seenMode: SeenMode | null = pool === (isCoach ? coachPaths : careerPlayers) ? null : isCoach ? 'coach' : 'career';
  const coachText = COACH_TEXT[locale];
  const challenge = useChallengeRound(daily, locale, duel);
  const t = translations[locale];
  const [questions, setQuestions] = useState<Question[]>(() => {
    if (duel?.role === 'respond' && duel.round) {
      const fromRound = decodeRound(duel.round, findPathEntry);
      if (fromRound) {
        if (seenMode) markSeen(seenMode, fromRound.map((q) => q.player.id));
        return fromRound;
      }
    }
    const round = duel ? withSeed(duel.seed, () => createRound(pool, seenMode)) : createRound(pool, seenMode);
    // Chi crea il duello con i giocatori scaricati lo registra con le domande esatte (si legge quando il duello viene inviato).
    if (duel?.role === 'create' && round.every((q) => /^w[dc]-/.test(q.player.id))) duel.round = encodeRound(round);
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
  const [revealStage, setRevealStage] = useState(1);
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
      mode: isCoach ? 'coach' : 'career',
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
  const visibleClubs = question.player.clubs;
  // I giocatori e gli allenatori poco noti o di altri tempi valgono di piu'; il gruppo fisso (senza dato) resta ai punti base.
  const tier = question && question.player.links !== undefined ? fameTierOf(pool, (entry) => entry.links, (entry) => entry.endYear)(question.player) : undefined;
  const tierMultiplier = tier !== undefined ? TIER_POINTS[tier] : 1;
  const potentialPoints = Math.round(POINTS[Math.min(revealStage - 1, POINTS.length - 1)] * tierMultiplier);

  useEffect(() => {
    if (countdownActive || selectedAnswer !== null || showResult || revealStage >= question.player.clubs.length) return;
    const timeout = setTimeout(() => setRevealStage((stage) => Math.min(stage + 1, question.player.clubs.length)), REVEAL_INTERVAL_MS);
    return () => clearTimeout(timeout);
  }, [questionIndex, selectedAnswer, showResult, revealStage, question.player.clubs.length, countdownActive]);

  const continueRound = () => {
    if (selectedAnswer === null) return;
    if (selectedAnswer === question.player.id) {
      setCorrectCount((value) => value + 1);
      setTotalPoints((value) => value + potentialPoints);
    }
    if (questionIndex === ROUND_LENGTH - 1) {
      setShowResult(true);
      return;
    }
    setQuestionIndex((value) => value + 1);
    setSelectedAnswer(null);
    setHiddenOptionIds([]);
    setRevealStage(1);
  };

  const restart = () => {
    setCountdownActive(true);
    setCountdownKey((value) => value + 1);
    setQuestions(createRound(pool, seenMode));
    resultIdRef.current = null;
    challenge.reset();
    setQuestionIndex(0);
    setSelectedAnswer(null);
    setHiddenOptionIds([]);
    setCorrectCount(0);
    setTotalPoints(0);
    setShowResult(false);
    setRevealStage(1);
  };

  const isCorrect = selectedAnswer === question.player.id;
  const progress = ((questionIndex + 1) / ROUND_LENGTH) * 100;

  return (
    <>
      <QuizFrame kind={isCoach ? 'coach' : 'career'} onBack={handleBack} points={totalPoints} index={questionIndex} total={ROUND_LENGTH} question={isCoach ? coachText.prompt : t.careerQuestionPrompt} hideBody={showResult} footer={!showResult && selectedAnswer !== null ? (
        <FeedbackCard correct={isCorrect} title={isCorrect ? t.correct : t.incorrect} detail={isCorrect ? `+${potentialPoints} ${t.pointsLabel}` : `${t.correctWas} ${question.player.name}`} buttonLabel={questionIndex === ROUND_LENGTH - 1 ? t.seeResults : t.continue} onContinue={continueRound} />
      ) : null}>
        {!showResult ? (
          <>
            <ClueHeader left={`${isCoach ? coachText.counter : t.careerClueCounter}: ${revealStage}/${question.player.clubs.length}`} points={potentialPoints} pointsLabel={t.pointsAvailable} difficulty={difficultyBadge(tier, kkCopy[locale])} />
            <CareerTimeline key={`timeline-${questionIndex}`} focusIndex={revealStage - 1} loanLabel={t.careerLoan} rows={visibleClubs.map((club, index) => ({ key: `${club.name}-${index}`, flag: club.flag, name: club.name, years: yearsText(club), loan: !!club.loan, tag: club.national ? coachText.national : undefined, revealed: index < revealStage }))} />
            {selectedAnswer === null && revealStage < question.player.clubs.length ? <GhostButton label={t.revealNextClue} onPress={() => setRevealStage((stage) => Math.min(stage + 1, question.player.clubs.length))} /> : null}
            <SectionLabel text={t.selectAnswer} />
            <QuizHelpControls key={questionIndex} locale={locale} optionIds={question.options.map((answer) => answer.id)} correctAnswerId={question.player.id} disabled={selectedAnswer !== null} onFiftyFifty={setHiddenOptionIds} onRevealAnswer={setSelectedAnswer} />
            <View style={{ height: 10 }} />
            <AnswerGrid answers={question.options.filter((answer) => !hiddenOptionIds.includes(answer.id)).map((answer) => ({ id: answer.id, label: answer.name }))} selectedId={selectedAnswer} correctId={question.player.id} onSelect={setSelectedAnswer} />
          </>
        ) : (
          <QuizResult locale={locale} overlay={challenge.overlay} bonus={challenge.banner} saveFailedText={saveFailed ? `${kkCopy[locale].saveFailed} (${saveReason})` : null} title={t.resultTitle} scoreLabel={t.resultScore} correct={correctCount} total={ROUND_LENGTH} points={totalPoints} pointsLabel={t.pointsLabel} xp={calculateQuizXp(correctCount)} correctLabel={t.correctAnswers} playAgainLabel={t.playAgain} homeLabel={t.backHome} onPlayAgain={restart} onHome={handleBack} />
        )}
        {!showResult && !isCoach ? <DemoNotice text={t.careerDemoNotice} /> : null}
      </QuizFrame>
      <QuizCountdown key={countdownKey} locale={locale} onComplete={() => setCountdownActive(false)} />
    </>
  );
}
