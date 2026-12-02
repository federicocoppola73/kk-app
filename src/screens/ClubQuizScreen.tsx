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
import { clubIdClubs, type ClubIdClub } from '../data/clubIdClubs';

const ROUND_LENGTH = 10;
const REVEAL_INTERVAL_MS = 4000;

type QuizQuestion = {
  club: ClubIdClub;
  options: ClubIdClub[];
};

type Props = {
  locale: SupportedLocale;
  onBack: () => void; daily?: DailyTemplate | null; duel?: DuelRun | null;
};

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
  return shuffle(clubIdClubs)
    .slice(0, ROUND_LENGTH)
    .map((club) => {
      const otherClubs = clubIdClubs.filter((candidate) => candidate.id !== club.id);
      const sameCity = shuffle(otherClubs.filter((candidate) => candidate.city === club.city));
      const sameCountry = shuffle(otherClubs.filter(
        (candidate) => candidate.country === club.country && candidate.city !== club.city,
      ));
      const otherCountries = shuffle(otherClubs.filter((candidate) => candidate.country !== club.country));
      const distractors = [...sameCity, ...sameCountry, ...otherCountries].slice(0, 5);
      return { club, options: shuffle([club, ...distractors]) };
    });
}

function getClues(club: ClubIdClub, t: typeof translations.en, locale: SupportedLocale): Clue[] {
  const clues: Clue[] = [
    { icon: '📅', label: t.clueFounded, value: String(club.foundedYear) },
    { icon: '🎨', label: t.clueColors, value: locale === 'it' ? club.colorsIt : club.colors },
    { icon: '🏟️', label: t.clueStadium, value: club.stadium },
  ];
  if (club.nickname?.trim()) clues.push({ icon: '🏷️', label: t.clueNickname, value: club.nickname });
  clues.push({ icon: '📍', label: t.clueCity, value: locale === 'it' ? club.cityIt : club.city });
  return clues;
}

export default function ClubQuizScreen({ locale, onBack, daily = null, duel = null }: Props) {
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
      mode: 'club',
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
  const clues = getClues(question.club, t, locale);
  const isCorrect = selectedAnswer === question.club.id;
  const progress = ((questionIndex + 1) / ROUND_LENGTH) * 100;
  const multipliers = clues.length === 5 ? [1, 0.8, 0.6, 0.4, 0.2] : [1, 0.75, 0.5, 0.25];
  const potentialPoints = Math.round(question.club.points * multipliers[Math.min(revealStage, clues.length - 1)]);

  useEffect(() => {
    if (countdownActive || selectedAnswer !== null || showResult || revealStage >= clues.length - 1) return;
    const timeout = setTimeout(() => {
      setRevealStage((stage) => Math.min(stage + 1, clues.length - 1));
    }, REVEAL_INTERVAL_MS);
    return () => clearTimeout(timeout);
  }, [questionIndex, selectedAnswer, showResult, revealStage, clues.length, countdownActive]);

  const revealNextClue = () => {
    setRevealStage((stage) => Math.min(stage + 1, clues.length - 1));
  };

  const restart = () => {
    setCountdownActive(true);
    setCountdownKey((value) => value + 1);
    setQuestions(createRound());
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
      setTotalPoints((value) => value + potentialPoints);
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
      <QuizFrame kind="club" onBack={handleBack} points={totalPoints} index={questionIndex} total={ROUND_LENGTH} question={t.clubQuestionPrompt} hideBody={showResult} footer={!showResult && selectedAnswer !== null ? (
        <FeedbackCard correct={isCorrect} title={isCorrect ? t.correct : t.incorrect} detail={isCorrect ? `+${potentialPoints} ${t.pointsLabel}` : `${t.correctWas} ${question.club.displayName}`} buttonLabel={questionIndex === ROUND_LENGTH - 1 ? t.seeResults : t.continue} onContinue={continueRound} />
      ) : null}>
        {!showResult ? (
          <>
            <ClueHeader left={`${t.clueCounter} ${revealStage + 1} / ${clues.length}`} points={potentialPoints} pointsLabel={t.pointsAvailable} />
            <CluePanel clues={clues.map((clue, index) => ({ key: clue.label, icon: clue.icon, label: clue.label, value: clue.value, revealed: index <= revealStage }))} />
            {selectedAnswer === null && revealStage < clues.length - 1 ? <GhostButton label={t.revealNextClue} onPress={revealNextClue} /> : null}
            <SectionLabel text={t.selectAnswer} />
            <QuizHelpControls key={questionIndex} locale={locale} optionIds={question.options.map((answer) => answer.id)} correctAnswerId={question.club.id} disabled={selectedAnswer !== null} onFiftyFifty={setHiddenOptionIds} onRevealAnswer={setSelectedAnswer} />
            <View style={{ height: 10 }} />
            <AnswerGrid answers={question.options.filter((answer) => !hiddenOptionIds.includes(answer.id)).map((answer) => ({ id: answer.id, label: answer.displayName }))} selectedId={selectedAnswer} correctId={question.club.id} onSelect={setSelectedAnswer} />
          </>
        ) : (
          <QuizResult locale={locale} overlay={challenge.overlay} bonus={challenge.banner} saveFailedText={saveFailed ? `${kkCopy[locale].saveFailed} (${saveReason})` : null} title={t.resultTitle} scoreLabel={t.resultScore} correct={correctCount} total={ROUND_LENGTH} points={totalPoints} pointsLabel={t.pointsLabel} xp={calculateQuizXp(correctCount)} correctLabel={t.correctAnswers} playAgainLabel={t.playAgain} homeLabel={t.backHome} onPlayAgain={restart} onHome={handleBack} />
        )}
        {!showResult ? <DemoNotice text={t.clubDemoNotice} /> : null}
      </QuizFrame>
      <QuizCountdown key={countdownKey} locale={locale} onComplete={() => setCountdownActive(false)} />
    </>
  );
}
