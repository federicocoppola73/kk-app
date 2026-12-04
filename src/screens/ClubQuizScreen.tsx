import React, { useEffect, useRef, useState } from 'react';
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
import { clubIdClubs } from '../data/clubIdClubs';
import { getClubData, findClubItem } from '../services/clubData';
import { CLUB_ID_PREFIX, cityName, colorsText, leagueLabel, type ClubItem, CLUB_MIX, fameTier } from '../utils/clubFormat';
import { decodeRound, encodeRound } from '../utils/duelRound';
import { markSeen, pickUnseen } from '../services/seenItems';

const ROUND_LENGTH = 10;
const REVEAL_INTERVAL_MS = 4000;

type QuizQuestion = {
  club: ClubItem;
  options: ClubItem[];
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

/** Il gruppo fisso (12 club), usato se i dati scaricati non ci sono ancora e per i vecchi duelli senza domande salvate. */
const FIXED_CLUBS: ClubItem[] = clubIdClubs.map((club) => ({
  id: club.id, name: club.displayName, country: club.country, league: club.country, founded: club.foundedYear,
  colors: [], colorsText: { en: club.colors, it: club.colorsIt }, city: club.city, cityIt: club.cityIt, points: club.points,
}));

/** I club scaricati da Wikidata (con tutti e 4 gli indizi); null se non sono ancora disponibili. */
function downloadedClubs(): ClubItem[] | null {
  const data = getClubData();
  return data && data.clubs.length >= 100 ? data.clubs : null;
}

function createRound(pool: ClubItem[], track: boolean): QuizQuestion[] {
  // Con i club scaricati si danno la precedenza ai mai visti (il gruppo fisso resta casuale, serve ai duelli con il solo seme).
  return (track ? pickUnseen('club', pool, ROUND_LENGTH, shuffle, { tierOf: (club) => fameTier(club.links), shares: CLUB_MIX }) : shuffle(pool).slice(0, ROUND_LENGTH))
    .map((club) => {
      // Risposte sbagliate credibili: prima lo stesso campionato, poi lo stesso Paese, poi gli altri. Mai due club con lo stesso nome.
      const otherClubs = pool.filter((candidate) => candidate.id !== club.id && candidate.name !== club.name);
      const sameLeague = shuffle(otherClubs.filter((candidate) => candidate.league === club.league && candidate.country === club.country));
      const sameCountry = shuffle(otherClubs.filter((candidate) => candidate.country === club.country && candidate.league !== club.league));
      const others = shuffle(otherClubs.filter((candidate) => candidate.country !== club.country));
      const distractors = [...sameLeague.slice(0, 3), ...sameCountry, ...sameLeague.slice(3), ...others].slice(0, 5);
      return { club, options: shuffle([club, ...distractors]) };
    });
}

/** Gli indizi, dal piu' difficile al piu' facile: anno di fondazione, colori, campionato, citta'. */
function getClues(club: ClubItem, t: typeof translations.en, locale: SupportedLocale): Clue[] {
  return [
    { icon: '📅', label: t.clueFounded, value: String(club.founded) },
    { icon: '🎨', label: t.clueColors, value: colorsText(club, locale) },
    { icon: '🏆', label: t.clueLeague, value: leagueLabel(club, locale) },
    { icon: '📍', label: t.clueCity, value: cityName(club, locale) },
  ];
}

export default function ClubQuizScreen({ locale, onBack, daily = null, duel = null }: Props) {
  const challenge = useChallengeRound(daily, locale, duel);
  const t = translations[locale];

  // Si sceglie una volta sola all'apertura. Duello: chi lo crea con i club scaricati salva le domande esatte nel duello,
  // chi risponde le ricostruisce; un duello senza domande salvate si gioca con il gruppo fisso e il seme, come prima.
  const [pool] = useState<ClubItem[]>(() => (duel?.role === 'respond' && !duel.round ? FIXED_CLUBS : downloadedClubs() ?? FIXED_CLUBS));
  const [questions, setQuestions] = useState<QuizQuestion[]>(() => {
    if (duel?.role === 'respond' && duel.round) {
      const fromRound = decodeRound(duel.round, findClubItem);
      if (fromRound) {
        markSeen('club', fromRound.map((q) => q.player.id));
        return fromRound.map((q) => ({ club: q.player as ClubItem, options: q.options as ClubItem[] }));
      }
    }
    const round = duel ? withSeed(duel.seed, () => createRound(pool, pool !== FIXED_CLUBS)) : createRound(pool, pool !== FIXED_CLUBS);
    if (duel?.role === 'create' && round.every((q) => q.club.id.startsWith(CLUB_ID_PREFIX))) {
      duel.round = encodeRound(round.map((q) => ({ player: q.club, options: q.options })));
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
  const multipliers = [1, 0.75, 0.5, 0.25];
  const tier = question.club.links !== undefined ? fameTier(question.club.links) : undefined;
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
    setQuestions(createRound(pool, pool !== FIXED_CLUBS));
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
        <FeedbackCard correct={isCorrect} title={isCorrect ? t.correct : t.incorrect} detail={isCorrect ? `+${potentialPoints} ${t.pointsLabel}` : `${t.correctWas} ${question.club.name}`} buttonLabel={questionIndex === ROUND_LENGTH - 1 ? t.seeResults : t.continue} onContinue={continueRound} />
      ) : null}>
        {!showResult ? (
          <>
            <ClueHeader left={`${t.clueCounter} ${revealStage + 1} / ${clues.length}`} points={potentialPoints} pointsLabel={t.pointsAvailable} difficulty={difficultyBadge(tier, kkCopy[locale])} />
            <CluePanel clues={clues.map((clue, index) => ({ key: clue.label, icon: clue.icon, label: clue.label, value: clue.value, revealed: index <= revealStage }))} />
            {selectedAnswer === null && revealStage < clues.length - 1 ? <GhostButton label={t.revealNextClue} onPress={revealNextClue} /> : null}
            <SectionLabel text={t.selectAnswer} />
            <QuizHelpControls key={questionIndex} locale={locale} optionIds={question.options.map((answer) => answer.id)} correctAnswerId={question.club.id} disabled={selectedAnswer !== null} onFiftyFifty={setHiddenOptionIds} onRevealAnswer={setSelectedAnswer} />
            <View style={{ height: 10 }} />
            <AnswerGrid answers={question.options.filter((answer) => !hiddenOptionIds.includes(answer.id)).map((answer) => ({ id: answer.id, label: answer.name }))} selectedId={selectedAnswer} correctId={question.club.id} onSelect={setSelectedAnswer} />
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
