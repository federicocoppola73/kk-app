import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import { AnswerGrid, CareerTimeline, ClueHeader, CluePanel, DemoNotice, FeedbackCard, GhostButton, QuizFrame, QuizResult, SectionLabel } from '../components/kk/quiz';
import { kkCopy } from '../i18n/kkCopy';
import { difficultyBadge } from '../utils/fameMix';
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
import { stadiums } from '../data/stadiums';
import { getClubData, findClubItem } from '../services/clubData';
import { STADIUM_ID_PREFIX, STADIUM_MIX, STADIUM_TIER_POINTS, capacityText, cityName, fameTier, leagueLabel, type StadiumItem } from '../utils/clubFormat';
import { decodeRound, encodeRound } from '../utils/duelRound';
import { markSeen, pickUnseen } from '../services/seenItems';

const ROUND_LENGTH = 10;
const REVEAL_INTERVAL_MS = 4000;
const POINTS_BY_CLUE = [200, 150, 100, 50];
const LAST_CLUE = POINTS_BY_CLUE.length - 1;

type QuizQuestion = { stadium: StadiumItem; options: StadiumItem[] };
type Props = { locale: SupportedLocale; onBack: () => void; daily?: DailyTemplate | null; duel?: DuelRun | null };
type Clue = { icon: string; label: string; value: string };

function shuffle<T>(items: T[]): T[] {
  const shuffled = [...items];
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

/** Il gruppo fisso (30 stadi), usato se i dati scaricati non ci sono ancora e per i vecchi duelli senza domande salvate. */
const FIXED_STADIUMS: StadiumItem[] = stadiums.map((stadium) => ({
  id: stadium.id, name: stadium.name, country: stadium.country, league: stadium.country, opened: stadium.openedYear, capacity: 0,
  capacityText: { en: stadium.capacityEn, it: stadium.capacityIt }, city: stadium.city, cityIt: stadium.cityIt,
}));

/** Gli stadi scaricati da Wikidata (con tutti e 4 gli indizi); null se non sono ancora disponibili. */
function downloadedStadiums(): StadiumItem[] | null {
  const data = getClubData();
  return data && data.stadiums.length >= 100 ? data.stadiums : null;
}

function createRound(pool: StadiumItem[], track: boolean): QuizQuestion[] {
  // Con gli stadi scaricati si danno la precedenza ai mai visti (il gruppo fisso resta casuale, serve ai duelli con il solo seme).
  return (track ? pickUnseen('stadium', pool, ROUND_LENGTH, shuffle, { tierOf: (stadium) => fameTier(stadium.fame), shares: STADIUM_MIX }) : shuffle(pool).slice(0, ROUND_LENGTH)).flatMap((stadium) => {
    const otherStadiums = pool.filter((candidate) => candidate.id !== stadium.id && candidate.name !== stadium.name);
    const sameCity = shuffle(otherStadiums.filter((candidate) => candidate.city === stadium.city && candidate.country === stadium.country));
    const sameCountry = shuffle(otherStadiums.filter((candidate) => candidate.country === stadium.country && candidate.city !== stadium.city));
    const otherCountries = shuffle(otherStadiums.filter((candidate) => candidate.country !== stadium.country));
    const distractors = [...sameCity, ...sameCountry, ...otherCountries].slice(0, 5);

    // Never serve a question with fewer than five distractors.
    if (distractors.length !== 5) return [];
    return [{ stadium, options: shuffle([stadium, ...distractors]) }];
  });
}

/** Gli indizi, dal piu' difficile al piu' facile: anno di apertura, capienza, campionato, citta'. */
function getClues(stadium: StadiumItem, t: typeof translations.en, locale: SupportedLocale): Clue[] {
  return [
    { icon: '📅', label: t.clueOpened, value: String(stadium.opened) },
    { icon: '👥', label: t.clueCapacity, value: capacityText(stadium, locale) },
    { icon: '🏆', label: t.clueLeague, value: leagueLabel(stadium, locale) },
    { icon: '📍', label: t.clueCity, value: cityName(stadium, locale) },
  ];
}

export default function StadiumQuizScreen({ locale, onBack, daily = null, duel = null }: Props) {
  const challenge = useChallengeRound(daily, locale, duel);
  const t = translations[locale];
  // Si sceglie una volta sola all'apertura. Duello: chi lo crea con gli stadi scaricati salva le domande esatte nel duello,
  // chi risponde le ricostruisce; un duello senza domande salvate si gioca con il gruppo fisso e il seme, come prima.
  const [pool] = useState<StadiumItem[]>(() => (duel?.role === 'respond' && !duel.round ? FIXED_STADIUMS : downloadedStadiums() ?? FIXED_STADIUMS));
  const [questions, setQuestions] = useState<QuizQuestion[]>(() => {
    if (duel?.role === 'respond' && duel.round) {
      const fromRound = decodeRound(duel.round, findClubItem);
      if (fromRound) {
        markSeen('stadium', fromRound.map((q) => q.player.id));
        return fromRound.map((q) => ({ stadium: q.player as StadiumItem, options: q.options as StadiumItem[] }));
      }
    }
    const round = duel ? withSeed(duel.seed, () => createRound(pool, pool !== FIXED_STADIUMS)) : createRound(pool, pool !== FIXED_STADIUMS);
    if (duel?.role === 'create' && round.length === ROUND_LENGTH && round.every((q) => q.stadium.id.startsWith(STADIUM_ID_PREFIX))) {
      duel.round = encodeRound(round.map((q) => ({ player: q.stadium, options: q.options })));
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
      mode: 'stadium',
      points: totalPoints,
      correctAnswers: correctCount,
      totalQuestions: questions.length,
      hintsUsed: getRoundHints(),
    }).then(() => challenge.settle(user.uid, { correctAnswers: correctCount, points: totalPoints }))
    .catch((error) => {
      console.warn('Unable to save completed quiz result:', error);
      setSaveFailed(true);
      setSaveReason(String((error as { code?: string; message?: string })?.code ?? (error as Error)?.message ?? error));
    });
  }, [showResult, totalPoints, correctCount, questions.length]);


  const question = questions[questionIndex];
  const clues = useMemo(() => question ? getClues(question.stadium, t, locale) : [], [question, t, locale]);
  const isCorrect = selectedAnswer === question?.stadium.id;
  const progress = ((questionIndex + 1) / ROUND_LENGTH) * 100;
  // Gli stadi poco noti valgono di piu'; senza il dato (gruppo fisso, dati vecchi) i punti restano quelli base.
  const tier = question && question.stadium.fame !== undefined ? fameTier(question.stadium.fame) : undefined;
  const tierMultiplier = tier !== undefined ? STADIUM_TIER_POINTS[tier] : 1;
  const potentialPoints = Math.round(POINTS_BY_CLUE[Math.min(revealStage, POINTS_BY_CLUE.length - 1)] * tierMultiplier);

  useEffect(() => {
    if (countdownActive || selectedAnswer !== null || showResult || revealStage >= LAST_CLUE) return;
    const timeout = setTimeout(() => setRevealStage((stage) => Math.min(stage + 1, LAST_CLUE)), REVEAL_INTERVAL_MS);
    return () => clearTimeout(timeout);
  }, [questionIndex, selectedAnswer, showResult, revealStage, countdownActive]);

  const revealNextClue = () => setRevealStage((stage) => Math.min(stage + 1, LAST_CLUE));

  const restart = () => {
    const nextRound = createRound(pool, pool !== FIXED_STADIUMS);
    if (nextRound.length !== ROUND_LENGTH) return;
    setCountdownActive(true);
    setCountdownKey((value) => value + 1);
    setQuestions(nextRound);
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
    if (selectedAnswer === null || !question) return;
    if (isCorrect) {
      setCorrectCount((value) => value + 1);
      setTotalPoints((value) => value + potentialPoints);
    }
    if (questionIndex === questions.length - 1) {
      setShowResult(true);
      return;
    }
    setQuestionIndex((value) => value + 1);
    setSelectedAnswer(null);
    setHiddenOptionIds([]);
    setRevealStage(0);
  };

  if (!question) return null;

  return (
    <>
      <QuizFrame kind="stadium" onBack={handleBack} points={totalPoints} index={questionIndex} total={ROUND_LENGTH} question={t.stadiumQuestionPrompt} hideBody={showResult} footer={!showResult && selectedAnswer !== null ? (
        <FeedbackCard correct={isCorrect} title={isCorrect ? t.correct : t.incorrect} detail={isCorrect ? `+${potentialPoints} ${t.pointsLabel}` : `${t.correctWas} ${question.stadium.name}`} buttonLabel={questionIndex === ROUND_LENGTH - 1 ? t.seeResults : t.continue} onContinue={continueRound} />
      ) : null}>
        {!showResult ? (
          <>
            <ClueHeader left={`${t.clueCounter} ${revealStage + 1} / ${clues.length}`} points={potentialPoints} pointsLabel={t.pointsAvailable} difficulty={difficultyBadge(tier, kkCopy[locale])} />
            <CluePanel clues={clues.map((clue, index) => ({ key: clue.label, icon: clue.icon, label: clue.label, value: clue.value, revealed: index <= revealStage }))} />
            {selectedAnswer === null && revealStage < LAST_CLUE ? <GhostButton label={t.revealNextClue} onPress={revealNextClue} /> : null}
            <SectionLabel text={t.selectAnswer} />
            <QuizHelpControls key={questionIndex} locale={locale} optionIds={question.options.map((answer) => answer.id)} correctAnswerId={question.stadium.id} disabled={selectedAnswer !== null} onFiftyFifty={setHiddenOptionIds} onRevealAnswer={setSelectedAnswer} />
            <View style={{ height: 10 }} />
            <AnswerGrid answers={question.options.filter((answer) => !hiddenOptionIds.includes(answer.id)).map((answer) => ({ id: answer.id, label: answer.name }))} selectedId={selectedAnswer} correctId={question.stadium.id} onSelect={setSelectedAnswer} />
          </>
        ) : (
          <QuizResult locale={locale} overlay={challenge.overlay} bonus={challenge.banner} saveFailedText={saveFailed ? `${kkCopy[locale].saveFailed} (${saveReason})` : null} title={t.resultTitle} scoreLabel={t.resultScore} correct={correctCount} total={ROUND_LENGTH} points={totalPoints} pointsLabel={t.pointsLabel} xp={calculateQuizXp(correctCount)} correctLabel={t.correctAnswers} playAgainLabel={t.playAgain} homeLabel={t.backHome} onPlayAgain={restart} onHome={handleBack} />
        )}
        {!showResult ? <DemoNotice text={t.stadiumDemoNotice} /> : null}
      </QuizFrame>
      <QuizCountdown key={countdownKey} locale={locale} onComplete={() => setCountdownActive(false)} />
    </>
  );
}
