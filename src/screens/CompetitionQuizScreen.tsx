import React, { useEffect, useRef, useState } from 'react';
import { StatusBar, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AnswerGrid, ClueHeader, CluePanel, FeedbackCard, GhostButton, QuizFrame, QuizResult, SectionLabel } from '../components/kk/quiz';
import { KText, ScreenHeaderBack } from '../components/kk/parts';
import { kk, fonts, useS } from '../theme/kk';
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
import { decodeRound, encodeRound } from '../utils/duelRound';
import { getRoundHints } from '../services/quizHints';
import { calculateQuizXp, createQuizResultId, recordCompletedQuiz } from '../services/quizResults';
import { findCompetitionRef, getCompetitionData, refreshCompetitionData, type CompetitionData } from '../services/competitionData';
import { COMPETITION_ID_SEP, COMPETITION_MIX, lineageKey, previousAppearances, teamFlag, teamName, tournamentName, type CompetitionItem } from '../utils/competitionFormat';
import { markSeen, pickUnseen } from '../services/seenItems';

const ROUND_LENGTH = 10;
const REVEAL_INTERVAL_MS = 4000;
const DISTRACTORS = 5;
const NEAR_YEARS = 24;

type QuizQuestion = { item: CompetitionItem; options: string[] };
type Clue = { icon: string; label: string; value: string };
type Props = { locale: SupportedLocale; onBack: () => void; daily?: DailyTemplate | null; duel?: DuelRun | null };

function shuffle<T>(items: T[]): T[] {
  const shuffled = [...items];
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

const yearOf = (year: string): number => Number.parseInt(year, 10) || 0;

/** Gli indizi dal piu' difficile al piu' facile: edizione, partecipazioni precedenti al torneo, piazzamento, allenatore, i due giocatori piu' presenti. Solo fatti della squadra in quell'edizione. */
function getClues(item: CompetitionItem, data: CompetitionData, locale: SupportedLocale): Clue[] {
  const copy = kkCopy[locale];
  const { edition, team } = item;
  const { tornei, squadre } = data.file;
  const host = edition.h?.length ? ` (${edition.h.map((h) => teamName(squadre, h, locale)).join(' / ')})` : '';
  const placing: Record<string, string> = {
    '1': copy.outWinner, '2': copy.outFinal, '3': copy.outThird, '4': copy.outFourth, sf: copy.outSemi,
    qf: copy.outQuarter, r16: copy.outR16, r32: copy.outR32, g2: copy.outGroup2, g: copy.outGroup,
  };
  const clues: Clue[] = [{ icon: '📅', label: copy.clueEdition, value: `${edition.y} ${tournamentName(tornei, edition.t, locale)}${host}` }];
  const before = previousAppearances(data.file.edizioni, edition, team);
  clues.push({ icon: '🔁', label: copy.cluePrevious, value: before === 0 ? copy.debut : String(before) });
  const players = edition.g?.[team]?.filter((name) => name.trim().length >= 2);
  clues.push({ icon: '🏅', label: copy.cluePlacement, value: placing[item.outcome] ?? item.outcome });
  const coach = edition.c?.[team];
  if (coach) clues.push({ icon: '🧑‍💼', label: copy.clueCoach, value: coach });
  if (players?.length) clues.push({ icon: '👟', label: copy.cluePlayers, value: players.join(', ') });
  return clues;
}

/** Risposte sbagliate: squadre che in quell'edizione NON c'erano, prima quelle dello stesso torneo e della stessa epoca. */
function pickDistractors(item: CompetitionItem, data: CompetitionData): string[] {
  const { edition } = item;
  const taken = new Set([...edition.a, ...Object.keys(edition.p)].map(lineageKey));
  taken.add(lineageKey(item.team));
  const near = new Set<string>();
  const sameTournament = new Set<string>();
  data.file.edizioni.forEach((other) => {
    if (other.t !== edition.t || other.i === edition.i) return;
    const close = Math.abs(yearOf(other.y) - yearOf(edition.y)) <= NEAR_YEARS;
    other.a.forEach((name) => { sameTournament.add(name); if (close) near.add(name); });
  });
  const valid = (name: string) => !taken.has(lineageKey(name)) && Boolean(data.file.squadre[name]);
  const chosen: string[] = [];
  const used = new Set<string>();
  const add = (names: Iterable<string>) => {
    for (const name of shuffle([...names].filter(valid))) {
      const key = lineageKey(name);
      if (chosen.length >= DISTRACTORS || used.has(key)) continue;
      used.add(key);
      chosen.push(name);
    }
  };
  // Il continente e' un indizio: gli errori credibili sono prima del suo stesso continente.
  const continent = data.file.squadre[item.team]?.k;
  const sameContinent = (name: string) => !continent || data.file.squadre[name]?.k === continent;
  add([...near].filter(sameContinent));
  add([...sameTournament].filter(sameContinent));
  add(Object.keys(data.file.squadre).filter(sameContinent));
  add(near);
  add(sameTournament);
  add(Object.keys(data.file.squadre));
  return chosen;
}

function createRound(data: CompetitionData): QuizQuestion[] {
  const usable = data.items.filter((item) => Boolean(item.edition.c?.[item.team]));
  // Le fasce si dosano a mano, una domanda alla volta, cosi' nello stesso giro non escono due volte la stessa edizione o la stessa squadra.
  const quotas = COMPETITION_MIX.flatMap((share, tier) => Array<number>(Math.round(share * ROUND_LENGTH)).fill(tier)).slice(0, ROUND_LENGTH);
  while (quotas.length < ROUND_LENGTH) quotas.push(0);
  const editions = new Set<string>();
  const teams = new Set<string>();
  const round: CompetitionItem[] = [];
  for (const tier of shuffle(quotas)) {
    const free = (item: CompetitionItem) => !editions.has(item.edition.i) && !teams.has(item.team);
    let pool = usable.filter((item) => item.tier === tier && free(item));
    if (pool.length === 0) pool = usable.filter(free);
    const [pick] = pickUnseen('competition', pool, 1, shuffle);
    if (!pick) continue;
    editions.add(pick.edition.i);
    teams.add(pick.team);
    round.push(pick);
  }
  return round.map((item) => ({ item, options: shuffle([item.team, ...pickDistractors(item, data)]) }));
}

/** Prepara i dati; se non sono ancora scaricati li cerca, altrimenti avvisa. */
export default function CompetitionQuizScreen({ locale, onBack, daily = null, duel = null }: Props) {
  const s = useS();
  const insets = useSafeAreaInsets();
  const [data, setData] = useState<CompetitionData | null>(() => getCompetitionData());
  const [tried, setTried] = useState(false);

  useEffect(() => {
    if (data) return;
    let alive = true;
    void refreshCompetitionData().catch(() => undefined).finally(() => {
      if (!alive) return;
      setData(getCompetitionData());
      setTried(true);
    });
    return () => { alive = false; };
  }, []);

  if (data) return <CompetitionRound locale={locale} onBack={onBack} data={data} daily={daily} duel={duel} />;
  const copy = kkCopy[locale];
  return (
    <View style={{ flex: 1, backgroundColor: kk.bgBottom }}>
      <StatusBar barStyle="light-content" />
      <LinearGradient colors={[kk.bgTop, kk.bgMid, kk.bgLow, kk.bgBottom]} locations={[0, 0.3, 0.55, 1]} style={StyleSheet.absoluteFill} />
      <View style={{ paddingTop: insets.top + s(8), paddingHorizontal: s(10) }}>
        <ScreenHeaderBack onPress={onBack} label={copy.back} />
      </View>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: s(30) }}>
        <KText style={{ textAlign: 'center', fontFamily: fonts.bold, fontSize: s(18), lineHeight: s(24), color: kk.white }}>{tried ? copy.competitionUnavailable : copy.competitionLoading}</KText>
      </View>
    </View>
  );
}

function CompetitionRound({ locale, onBack, data, daily = null, duel = null }: Props & { data: CompetitionData }) {
  const challenge = useChallengeRound(daily, locale, duel);
  const t = translations[locale];
  const copy = kkCopy[locale];
  const { squadre } = data.file;

  // Duello: chi lo crea salva le domande esatte (edizione e squadra, risposte comprese), chi risponde le ricostruisce.
  const [questions, setQuestions] = useState<QuizQuestion[]>(() => {
    if (duel?.role === 'respond' && duel.round) {
      const fromRound = decodeRound(duel.round, findCompetitionRef);
      if (fromRound && fromRound.every((q) => data.byId.has(q.player.id))) {
        markSeen('competition', fromRound.map((q) => q.player.id));
        return fromRound.map((q) => ({ item: q.player, options: q.options.map((option) => option.team) }));
      }
    }
    const round = duel ? withSeed(duel.seed, () => createRound(data)) : createRound(data);
    if (duel?.role === 'create') {
      duel.round = encodeRound(round.map((q) => ({ player: q.item, options: q.options.map((team) => ({ id: `${q.item.edition.i}${COMPETITION_ID_SEP}${team}`, team })) })));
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
  const total = questions.length;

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
      mode: 'competition',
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
  const clues = getClues(question.item, data, locale);
  const isCorrect = selectedAnswer === question.item.team;
  const multipliers = clues.length >= 5 ? [1, 0.8, 0.6, 0.4, 0.2] : clues.length === 4 ? [1, 0.75, 0.5, 0.25] : [1, 0.6, 0.3];
  const potentialPoints = Math.round(question.item.points * multipliers[Math.min(revealStage, clues.length - 1)]);
  const label = (team: string) => `${teamFlag(squadre, team)} ${teamName(squadre, team, locale)}`.trim();

  useEffect(() => {
    if (countdownActive || selectedAnswer !== null || showResult || revealStage >= clues.length - 1) return;
    const timeout = setTimeout(() => setRevealStage((stage) => Math.min(stage + 1, clues.length - 1)), REVEAL_INTERVAL_MS);
    return () => clearTimeout(timeout);
  }, [questionIndex, selectedAnswer, showResult, revealStage, clues.length, countdownActive]);

  const restart = () => {
    setCountdownActive(true);
    setCountdownKey((value) => value + 1);
    setQuestions(createRound(data));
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
    if (questionIndex === total - 1) {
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
      <QuizFrame kind="competition" onBack={handleBack} points={totalPoints} index={questionIndex} total={total} question={copy.competitionQuestion} hideBody={showResult} footer={!showResult && selectedAnswer !== null ? (
        <FeedbackCard correct={isCorrect} title={isCorrect ? t.correct : t.incorrect} detail={isCorrect ? `+${potentialPoints} ${t.pointsLabel}` : `${t.correctWas} ${teamName(squadre, question.item.team, locale)}`} buttonLabel={questionIndex === total - 1 ? t.seeResults : t.continue} onContinue={continueRound} />
      ) : null}>
        {!showResult ? (
          <>
            <ClueHeader left={`${t.clueCounter} ${revealStage + 1} / ${clues.length}`} points={potentialPoints} pointsLabel={t.pointsLabel} difficulty={difficultyBadge(question.item.tier, copy)} />
            <CluePanel clues={clues.map((clue, index) => ({ key: clue.label, icon: clue.icon, label: clue.label, value: clue.value, revealed: index <= revealStage }))} />
            {selectedAnswer === null && revealStage < clues.length - 1 ? <GhostButton label={t.revealNextClue} onPress={() => setRevealStage((stage) => Math.min(stage + 1, clues.length - 1))} /> : null}
            <SectionLabel text={t.selectAnswer} />
            <QuizHelpControls key={questionIndex} locale={locale} optionIds={question.options} correctAnswerId={question.item.team} disabled={selectedAnswer !== null} onFiftyFifty={setHiddenOptionIds} onRevealAnswer={setSelectedAnswer} />
            <View style={{ height: 10 }} />
            <AnswerGrid answers={question.options.filter((team) => !hiddenOptionIds.includes(team)).map((team) => ({ id: team, label: label(team) }))} selectedId={selectedAnswer} correctId={question.item.team} onSelect={setSelectedAnswer} />
          </>
        ) : (
          <QuizResult locale={locale} overlay={challenge.overlay} bonus={challenge.banner} saveFailedText={saveFailed ? `${copy.saveFailed} (${saveReason})` : null} title={t.resultTitle} scoreLabel={t.resultScore} correct={correctCount} total={ROUND_LENGTH} points={totalPoints} pointsLabel={t.pointsLabel} xp={calculateQuizXp(correctCount)} correctLabel={t.correctAnswers} playAgainLabel={t.playAgain} homeLabel={t.backHome} onPlayAgain={restart} onHome={handleBack} />
        )}
      </QuizFrame>
      <QuizCountdown key={countdownKey} locale={locale} onComplete={() => setCountdownActive(false)} />
    </>
  );
}
