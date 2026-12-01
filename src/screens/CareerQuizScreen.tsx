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
import { careerPlayers, type CareerPlayer } from '../data/careerPaths';

const ROUND_LENGTH = 10;
const REVEAL_INTERVAL_MS = 4000;
const POINTS = [200, 160, 120, 80, 40];

type Question = { player: CareerPlayer; options: CareerPlayer[] };
type Props = { locale: SupportedLocale; onBack: () => void; daily?: DailyTemplate | null; duel?: DuelRun | null };

function shuffle<T>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function similarity(a: CareerPlayer, b: CareerPlayer): number {
  const aClubs = new Set(a.clubs.map((club) => club.name));
  return b.clubs.reduce((score, club) => score + (aClubs.has(club.name) ? 1 : 0), 0);
}

function createRound(): Question[] {
  return shuffle(careerPlayers).slice(0, ROUND_LENGTH).map((player) => {
    const candidates = careerPlayers.filter((candidate) => candidate.id !== player.id)
      .map((candidate) => ({ candidate, score: similarity(player, candidate) }))
      .sort((a, b) => b.score - a.score);
    const top = candidates.slice(0, Math.min(10, candidates.length));
    const distractors = shuffle(top).slice(0, 5).map((item) => item.candidate);
    return { player, options: shuffle([player, ...distractors]) };
  });
}

export default function CareerQuizScreen({ locale, onBack, daily = null, duel = null }: Props) {
  const challenge = useChallengeRound(daily, locale, duel);
  const t = translations[locale];
  const [questions, setQuestions] = useState<Question[]>(() => (duel ? withSeed(duel.seed, createRound) : createRound()));
  const [questionIndex, setQuestionIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [hiddenOptionIds, setHiddenOptionIds] = useState<string[]>([]);
  const [correctCount, setCorrectCount] = useState(0);
  const [totalPoints, setTotalPoints] = useState(0);
  const [showResult, setShowResult] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [saveReason, setSaveReason] = useState('');
  const handleBack = useQuizExitConfirmation(locale, showResult, onBack);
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
      mode: 'career',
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
  const potentialPoints = POINTS[Math.min(revealStage - 1, POINTS.length - 1)];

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
    setQuestions(createRound());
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
      <QuizFrame kind="career" onBack={handleBack} points={totalPoints} index={questionIndex} total={ROUND_LENGTH} question={t.careerQuestionPrompt} hideBody={showResult} footer={!showResult && selectedAnswer !== null ? (
        <FeedbackCard correct={isCorrect} title={isCorrect ? t.correct : t.incorrect} detail={isCorrect ? `+${potentialPoints} ${t.pointsLabel}` : `${t.correctWas} ${question.player.name}`} buttonLabel={questionIndex === ROUND_LENGTH - 1 ? t.seeResults : t.continue} onContinue={continueRound} />
      ) : null}>
        {!showResult ? (
          <>
            <ClueHeader left={`${t.careerClueCounter}: ${revealStage}/${question.player.clubs.length}`} points={potentialPoints} pointsLabel={t.pointsAvailable} />
            <CareerTimeline loanLabel={t.careerLoan} rows={visibleClubs.map((club, index) => ({ key: `${club.name}-${index}`, flag: club.flag, name: club.name, years: `${club.from}–${club.to}`, loan: !!club.loan, revealed: index < revealStage }))} />
            {selectedAnswer === null && revealStage < question.player.clubs.length ? <GhostButton label={t.revealNextClue} onPress={() => setRevealStage((stage) => Math.min(stage + 1, question.player.clubs.length))} /> : null}
            <SectionLabel text={t.selectAnswer} />
            <QuizHelpControls key={questionIndex} locale={locale} optionIds={question.options.map((answer) => answer.id)} correctAnswerId={question.player.id} disabled={selectedAnswer !== null} onFiftyFifty={setHiddenOptionIds} onRevealAnswer={setSelectedAnswer} />
            <View style={{ height: 10 }} />
            <AnswerGrid answers={question.options.filter((answer) => !hiddenOptionIds.includes(answer.id)).map((answer) => ({ id: answer.id, label: answer.name }))} selectedId={selectedAnswer} correctId={question.player.id} onSelect={setSelectedAnswer} />
          </>
        ) : (
          <QuizResult overlay={challenge.overlay} bonus={challenge.banner} saveFailedText={saveFailed ? `${kkCopy[locale].saveFailed} (${saveReason})` : null} title={t.resultTitle} scoreLabel={t.resultScore} correct={correctCount} total={ROUND_LENGTH} points={totalPoints} pointsLabel={t.pointsLabel} xp={calculateQuizXp(correctCount)} correctLabel={t.correctAnswers} playAgainLabel={t.playAgain} homeLabel={t.backHome} onPlayAgain={restart} onHome={handleBack} />
        )}
        {!showResult ? <DemoNotice text={t.careerDemoNotice} /> : null}
      </QuizFrame>
      <QuizCountdown key={countdownKey} locale={locale} onComplete={() => setCountdownActive(false)} />
    </>
  );
}
