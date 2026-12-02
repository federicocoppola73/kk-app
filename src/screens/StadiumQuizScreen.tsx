import React, { useEffect, useMemo, useRef, useState } from 'react';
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
import { stadiums, type Stadium } from '../data/stadiums';

const ROUND_LENGTH = 10;
const REVEAL_INTERVAL_MS = 4000;
const POINTS_BY_CLUE = [200, 160, 120, 80, 40];

type QuizQuestion = { stadium: Stadium; options: Stadium[] };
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

function createRound(): QuizQuestion[] {
  return shuffle(stadiums).slice(0, ROUND_LENGTH).flatMap((stadium) => {
    const otherStadiums = stadiums.filter((candidate) => candidate.id !== stadium.id);
    const sameCity = shuffle(otherStadiums.filter(
      (candidate) => candidate.city === stadium.city && candidate.country === stadium.country,
    ));
    const sameCountry = shuffle(otherStadiums.filter(
      (candidate) => candidate.country === stadium.country && candidate.city !== stadium.city,
    ));
    const otherCountries = shuffle(otherStadiums.filter((candidate) => candidate.country !== stadium.country));
    const distractors = [...sameCity, ...sameCountry, ...otherCountries].slice(0, 5);

    // Never serve a question with fewer than three geographically valid distractors.
    if (distractors.length !== 5) return [];
    return [{ stadium, options: shuffle([stadium, ...distractors]) }];
  });
}

function getClues(stadium: Stadium, t: typeof translations.en, locale: SupportedLocale): Clue[] {
  return [
    { icon: '📅', label: t.clueOpened, value: String(stadium.openedYear) },
    { icon: '👥', label: t.clueCapacity, value: locale === 'it' ? stadium.capacityIt : stadium.capacityEn },
    { icon: '🏆', label: t.clueEvent, value: locale === 'it' ? stadium.eventIt : stadium.eventEn },
    { icon: '📍', label: t.clueLocation, value: locale === 'it' ? stadium.cityIt + ', ' + stadium.countryIt : stadium.city + ', ' + stadium.country },
    { icon: '⚽', label: t.clueHomeTeams, value: (locale === 'it' ? stadium.homeTeamsIt : stadium.homeTeamsEn).join(', ') },
  ];
}

export default function StadiumQuizScreen({ locale, onBack, daily = null, duel = null }: Props) {
  const challenge = useChallengeRound(daily, locale, duel);
  const t = translations[locale];
  const [questions, setQuestions] = useState<QuizQuestion[]>(() => (duel ? withSeed(duel.seed, createRound) : createRound()));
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
  const potentialPoints = POINTS_BY_CLUE[Math.min(revealStage, POINTS_BY_CLUE.length - 1)];

  useEffect(() => {
    if (countdownActive || selectedAnswer !== null || showResult || revealStage >= 4) return;
    const timeout = setTimeout(() => setRevealStage((stage) => Math.min(stage + 1, 4)), REVEAL_INTERVAL_MS);
    return () => clearTimeout(timeout);
  }, [questionIndex, selectedAnswer, showResult, revealStage, countdownActive]);

  const revealNextClue = () => setRevealStage((stage) => Math.min(stage + 1, 4));

  const restart = () => {
    const nextRound = createRound();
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
            <ClueHeader left={`${t.clueCounter} ${revealStage + 1} / 5`} points={potentialPoints} pointsLabel={t.pointsAvailable} />
            <CluePanel clues={clues.map((clue, index) => ({ key: clue.label, icon: clue.icon, label: clue.label, value: clue.value, revealed: index <= revealStage }))} />
            {selectedAnswer === null && revealStage < 4 ? <GhostButton label={t.revealNextClue} onPress={revealNextClue} /> : null}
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
