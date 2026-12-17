/**
 * Chrono: 4 carte da mettere in ordine di anno, 10 round per partita, 4 tentativi per round.
 * - Chrono Player: calciatori per anno di nascita.
 * - Chrono Club & Stadium: club per anno di fondazione e stadi per anno di inaugurazione (un tipo per round).
 * Si toccano le carte dalla piu' antica alla piu' recente; dopo "Conferma" le carte al posto giusto restano bloccate.
 * La logica (scelta delle carte, controllo, punti) e' in utils/chronology.ts.
 * A fine partita il risultato si salva come gli altri quiz (modalita' chrono-player, chrono-venue): XP, punti, statistiche e badge.
 * Le modalita' Chrono restano fuori dai tornei weekend e settimanale.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StatusBar, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FeedbackCard, KCard, QuizFrame, QuizResult, YellowButton } from '../components/kk/quiz';
import { KText, ScreenHeaderBack } from '../components/kk/parts';
import QuizCountdown from '../components/QuizCountdown';
import QuizHelpControls from '../components/QuizHelpControls';
import { kk, fonts, useS } from '../theme/kk';
import { kkCopy } from '../i18n/kkCopy';
import { CHRONO_LEVEL, CHRONO_ORDER, CHRONO_QUESTION, CHRONO_TEXT } from '../i18n/chronoCopy';
import { translations } from '../i18n/translations';
import type { SupportedLocale } from '../i18n/locales';
import { useQuizExitConfirmation } from '../hooks/useQuizExitConfirmation';
import { auth } from '../services/firebase';
import { getRoundHints, resetRoundHints } from '../services/quizHints';
import { calculateQuizXp, createQuizResultId, recordCompletedQuiz } from '../services/quizResults';
import { getFootballData, loadFootballData, type FootballData } from '../services/footballData';
import { getClubData, loadClubData, type ClubData } from '../services/clubData';
import { getSeen, markSeen, resetSeen, type SeenMode } from '../services/seenItems';
import { cityName, countryName, fameTier, type ClubItem, type StadiumItem } from '../utils/clubFormat';
import { flagEmoji } from '../utils/footballFormat';
import {
  CHRONO_CARDS, CHRONO_GAME_LENGTH, checkChronoGuess, chronoCountsAsCorrect, chronoMaxAttempts, chronoPoints, createChronoGame,
  pickChronoLock, pickChronoReveal, type ChronoEntry, type ChronoLevel, type ChronoMode, type ChronoRound, type ChronoSources,
} from '../utils/chronology';

type Props = { mode: ChronoMode; locale: SupportedLocale; onBack: () => void };

const LEVEL_COLORS: Record<ChronoLevel, string> = { veryEasy: '#58D82A', easy: '#9BE23A', medium: '#FFC93C', hard: '#FF6A5F' };
const SEEN_MODE: Record<ChronoMode, SeenMode> = { player: 'chronoPlayer', venue: 'chronoVenue' };
const MIN_YEAR = 1800;

/** Le carte possibili di una modalita', dai dati scaricati (calciatori con l'anno di nascita, club con la fondazione, stadi con l'apertura). */
function buildSources(mode: ChronoMode, football: FootballData | null, clubs: ClubData | null): ChronoSources | null {
  const maxYear = new Date().getFullYear();
  const valid = (year: number | null | undefined): year is number => typeof year === 'number' && year >= MIN_YEAR && year <= maxYear;
  if (mode === 'player') {
    if (!football) return null;
    const entries: ChronoEntry[] = [];
    for (const player of football.players) if (valid(player.birthYear)) entries.push({ id: player.id, year: player.birthYear, tier: fameTier(player.links) });
    return entries.length >= CHRONO_CARDS ? { player: entries } : null;
  }
  if (!clubs) return null;
  const clubEntries: ChronoEntry[] = [];
  for (const club of clubs.clubs) if (valid(club.founded)) clubEntries.push({ id: club.id, year: club.founded, tier: fameTier(club.links) });
  const stadiumEntries: ChronoEntry[] = [];
  for (const stadium of clubs.stadiums) if (valid(stadium.opened)) stadiumEntries.push({ id: stadium.id, year: stadium.opened, tier: fameTier(stadium.fame) });
  return clubEntries.length + stadiumEntries.length >= CHRONO_CARDS ? { club: clubEntries, stadium: stadiumEntries } : null;
}

/** Una partita nuova: si evitano le carte gia' viste; se non bastano piu' si riparte da capo. Poi le carte della partita si segnano come viste. */
function newGame(mode: ChronoMode, sources: ChronoSources): ChronoRound[] {
  const seenMode = SEEN_MODE[mode];
  let rounds = createChronoGame(sources, getSeen(seenMode));
  if (rounds.length < CHRONO_GAME_LENGTH) {
    resetSeen(seenMode);
    rounds = createChronoGame(sources);
  }
  markSeen(seenMode, rounds.flatMap((round) => round.solution));
  return rounds;
}

/** Prepara i dati (gli stessi degli altri quiz); se non sono ancora pronti li carica, altrimenti avvisa. */
export default function ChronoQuizScreen({ mode, locale, onBack }: Props) {
  const s = useS();
  const insets = useSafeAreaInsets();
  const [football, setFootball] = useState<FootballData | null>(() => getFootballData());
  const [clubs, setClubs] = useState<ClubData | null>(() => getClubData());
  const [tried, setTried] = useState(false);
  const sources = useMemo(() => buildSources(mode, football, clubs), [mode, football, clubs]);

  useEffect(() => {
    if (sources) return;
    let alive = true;
    void Promise.all([loadFootballData(), loadClubData()])
      .then(([loadedFootball, loadedClubs]) => {
        if (!alive) return;
        if (loadedFootball) setFootball(loadedFootball);
        if (loadedClubs) setClubs(loadedClubs);
      })
      .catch(() => undefined)
      .finally(() => {
        if (!alive) return;
        setFootball((current) => current ?? getFootballData());
        setClubs((current) => current ?? getClubData());
        setTried(true);
      });
    return () => { alive = false; };
  }, []);

  if (sources) return <ChronoGame mode={mode} locale={locale} onBack={onBack} sources={sources} football={football} clubs={clubs} />;
  const copy = kkCopy[locale];
  return (
    <View style={{ flex: 1, backgroundColor: kk.bgBottom }}>
      <StatusBar barStyle="light-content" />
      <LinearGradient colors={[kk.bgTop, kk.bgMid, kk.bgLow, kk.bgBottom]} locations={[0, 0.3, 0.55, 1]} style={StyleSheet.absoluteFill} />
      <View style={{ paddingTop: insets.top + s(8), paddingHorizontal: s(10) }}>
        <ScreenHeaderBack onPress={onBack} label={copy.back} />
      </View>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: s(30) }}>
        {!tried && <ActivityIndicator size="large" color={kk.white} style={{ marginBottom: s(18) }} />}
        <KText style={{ textAlign: 'center', fontFamily: fonts.bold, fontSize: s(18), lineHeight: s(24), color: kk.white }}>{tried ? CHRONO_TEXT.unavailable[locale] : CHRONO_TEXT.loading[locale]}</KText>
      </View>
    </View>
  );
}

const emptySlots = (): string[] => Array<string>(CHRONO_CARDS).fill('');

type CardInfo = { name: string; subtitle: string };

/** Nome e seconda riga di una carta, per riconoscerla: il Paese del calciatore, citta' e Paese di club e stadi. */
function cardInfo(kind: ChronoRound['kind'], id: string, football: FootballData | null, clubs: ClubData | null, locale: SupportedLocale): CardInfo {
  if (kind === 'player') {
    const player = football?.byId.get(id);
    return { name: player?.name ?? '', subtitle: player?.nationality ? `${flagEmoji(player.nationality)} ${countryName(player.nationality, locale)}` : '' };
  }
  const item = clubs?.byId.get(id) as ClubItem | StadiumItem | undefined;
  if (!item) return { name: '', subtitle: '' };
  return { name: item.name, subtitle: [cityName(item, locale), countryName(item.country, locale)].filter(Boolean).join(' · ') };
}

function ChronoGame({ mode, locale, onBack, sources, football, clubs }: Props & { sources: ChronoSources; football: FootballData | null; clubs: ClubData | null }) {
  const s = useS();
  const t = translations[locale];
  const copy = kkCopy[locale];
  const text = (v: Record<SupportedLocale, string>) => v[locale];

  const [rounds, setRounds] = useState<ChronoRound[]>(() => newGame(mode, sources));
  const [roundIndex, setRoundIndex] = useState(0);
  const [placed, setPlaced] = useState<string[]>(emptySlots);       // codice della carta in ogni posizione ('' = vuota)
  const [locked, setLocked] = useState<boolean[]>(() => Array<boolean>(CHRONO_CARDS).fill(false));
  const [attempts, setAttempts] = useState(0);
  const [lastCorrect, setLastCorrect] = useState<number | null>(null);
  const [revealed, setRevealed] = useState<string[]>([]);           // carte di cui si vede l'anno (aiuto 50/50)
  const [status, setStatus] = useState<'playing' | 'solved' | 'failed'>('playing');
  const [solvedCount, setSolvedCount] = useState(0);
  const [totalPoints, setTotalPoints] = useState(0);
  const [earned, setEarned] = useState(0);
  const [showResult, setShowResult] = useState(false);
  const [countdownKey, setCountdownKey] = useState(0);
  const [saveFailed, setSaveFailed] = useState(false);
  const [saveReason, setSaveReason] = useState('');
  const resultIdRef = useRef<string | null>(null);
  const handleBack = useQuizExitConfirmation(locale, showResult, onBack);

  useEffect(() => { resetRoundHints(); }, []);

  // Fine partita: il risultato si salva come negli altri quiz (XP, punti, statistiche, badge).
  useEffect(() => {
    if (!showResult || rounds.length !== CHRONO_GAME_LENGTH) return;
    setSaveFailed(false);
    const user = auth.currentUser;
    if (!user) {
      console.warn('Chrono result was not saved because no authenticated user is available.');
      setSaveFailed(true);
      setSaveReason('no-user');
      return;
    }
    const resultId = resultIdRef.current ?? createQuizResultId(user.uid);
    resultIdRef.current = resultId;
    void recordCompletedQuiz(user.uid, resultId, {
      mode: `chrono-${mode}`,
      points: totalPoints,
      correctAnswers: solvedCount,
      totalQuestions: CHRONO_GAME_LENGTH,
      hintsUsed: getRoundHints(),
    }).catch((error) => {
      console.warn('Unable to save completed chrono result:', error);
      setSaveFailed(true);
      setSaveReason(String((error as { code?: string; message?: string })?.code ?? (error as Error)?.message ?? error));
    });
  }, [showResult]);

  const total = rounds.length;
  const round = rounds[Math.min(roundIndex, total - 1)];
  // L'ordine in cui l'aiuto 50/50 scopre gli anni: due carte a caso per ogni round.
  const revealOrder = useMemo(() => (round ? pickChronoReveal(round, CHRONO_CARDS) : []), [round]);
  const done = status !== 'playing';
  const maxAttempts = round ? chronoMaxAttempts(round.level) : 3;
  const allPlaced = placed.every(Boolean);

  const resetRoundState = () => {
    setPlaced(emptySlots());
    setLocked(Array<boolean>(CHRONO_CARDS).fill(false));
    setAttempts(0);
    setLastCorrect(null);
    setRevealed([]);
    setStatus('playing');
    setEarned(0);
  };

  const tapCard = (id: string) => {
    if (done) return;
    const at = placed.indexOf(id);
    if (at >= 0) {
      if (locked[at]) return;
      setPlaced((p) => p.map((x, i) => (i === at ? '' : x)));
      return;
    }
    const free = placed.indexOf('');
    if (free >= 0) setPlaced((p) => p.map((x, i) => (i === free ? id : x)));
  };

  const confirm = () => {
    if (done || !allPlaced) return;
    const check = checkChronoGuess(round.solution, placed);
    const attempt = attempts + 1;
    setAttempts(attempt);
    setLastCorrect(check.correct.filter(Boolean).length);
    if (check.solved) {
      const points = chronoPoints(attempt);
      setEarned(points);
      setTotalPoints((v) => v + points);
      if (chronoCountsAsCorrect(attempt)) setSolvedCount((v) => v + 1);
      setLocked(Array<boolean>(CHRONO_CARDS).fill(true));
      setStatus('solved');
    } else if (attempt >= chronoMaxAttempts(round.level)) {
      setPlaced(round.solution);
      setLocked(Array<boolean>(CHRONO_CARDS).fill(true));
      setStatus('failed');
    } else {
      // Le carte giuste restano bloccate, le altre tornano da sistemare.
      setLocked(check.correct);
      setPlaced((p) => p.map((x, i) => (check.correct[i] ? x : '')));
    }
  };

  /** Aiuto "Risposta": mette e blocca una carta al suo posto giusto. */
  const lockOne = () => {
    const pick = pickChronoLock(round, placed);
    if (!pick) return;
    setPlaced((p) => p.map((x, i) => (i === pick.position ? pick.id : x === pick.id ? '' : x)));
    setLocked((l) => l.map((x, i) => x || i === pick.position));
  };

  const next = () => {
    if (roundIndex === total - 1) { setShowResult(true); return; }
    setRoundIndex((v) => v + 1);
    resetRoundState();
  };

  const restart = () => {
    setCountdownKey((v) => v + 1);
    setRounds(newGame(mode, sources));
    setRoundIndex(0);
    resetRoundState();
    resultIdRef.current = null;
    resetRoundHints();
    setSolvedCount(0);
    setTotalPoints(0);
    setShowResult(false);
  };

  const cards = round?.cards ?? [];
  const yearShown = (id: string) => done || revealed.includes(id);
  const footer = !showResult && done ? (
    <FeedbackCard correct={status === 'solved'} title={status === 'solved' ? text(CHRONO_TEXT.solved) : text(CHRONO_TEXT.failed)} detail={status === 'solved' ? `+${earned} ${t.pointsLabel}` : text(CHRONO_TEXT.failedDetail)} buttonLabel={roundIndex === total - 1 ? t.seeResults : t.continue} onContinue={next} />
  ) : null;
  const small = { fontFamily: fonts.heavy, fontSize: s(12.5), letterSpacing: 1, color: kk.soft } as const;

  return (
    <>
      <QuizFrame kind={`chrono-${mode}`} onBack={handleBack} points={totalPoints} index={roundIndex} total={total || CHRONO_GAME_LENGTH} question={round ? CHRONO_QUESTION[round.kind][locale] : ''} hideBody={showResult} footer={footer}>
        {!showResult && round ? (
          <>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginHorizontal: s(18), marginTop: s(12) }}>
              <KText style={{ fontFamily: fonts.heavy, fontSize: s(15), letterSpacing: 0.8, color: kk.soft }}>{text(CHRONO_TEXT.attempt).toUpperCase()} {Math.min(attempts + (done ? 0 : 1), maxAttempts)} / {maxAttempts}</KText>
              <KText style={{ fontFamily: fonts.heavy, fontSize: s(15), letterSpacing: 0.8, color: LEVEL_COLORS[round.level] }}>{text(CHRONO_LEVEL[round.level])}</KText>
            </View>
            <KText style={{ marginHorizontal: s(18), marginTop: s(4), fontFamily: fonts.semi, fontSize: s(14.5), color: kk.soft }}>
              {status === 'playing' && lastCorrect !== null ? `${lastCorrect} / ${CHRONO_CARDS} ${text(CHRONO_TEXT.inPlace)} · ` : ''}{round ? text(CHRONO_ORDER[round.kind].hint) : ''}
            </KText>
            <KText style={{ ...small, marginHorizontal: s(18), marginTop: s(8) }}>↑ {round ? text(CHRONO_ORDER[round.kind].first) : ''}</KText>
            <View style={{ marginTop: s(4) }}>
              {cards.map((card) => {
                const info = cardInfo(round.kind, card.id, football, clubs, locale);
                const slot = placed.indexOf(card.id);
                const isLocked = slot >= 0 && locked[slot];
                const green = isLocked && status !== 'failed';
                const border = green ? '#58D82A' : status === 'failed' ? 'rgba(255,93,82,0.85)' : slot >= 0 ? kk.yellow : 'rgba(96,150,215,0.45)';
                return (
                  <Pressable key={card.id} onPress={() => tapCard(card.id)} accessibilityRole="button" style={{ marginHorizontal: s(15), marginTop: s(8) }}>
                    <KCard style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: s(11), paddingHorizontal: s(12), borderWidth: 2, borderColor: border }}>
                      <View style={{ width: s(38), height: s(38), borderRadius: s(19), alignItems: 'center', justifyContent: 'center', backgroundColor: green ? '#2E9E2E' : slot >= 0 ? kk.yellow : 'rgba(96,150,215,0.18)' }}>
                        <KText style={{ fontFamily: fonts.condHeavy, fontSize: s(24), color: green ? kk.white : slot >= 0 ? kk.navyText : kk.soft }}>{slot >= 0 ? String(slot + 1) : ''}</KText>
                      </View>
                      <View style={{ flex: 1, marginLeft: s(12) }}>
                        <KText numberOfLines={2} style={{ fontFamily: fonts.bold, fontSize: s(18), lineHeight: s(22), color: kk.white }}>{info.name}</KText>
                        {info.subtitle ? <KText numberOfLines={1} style={{ fontFamily: fonts.semi, fontSize: s(14), color: kk.soft }}>{info.subtitle}</KText> : null}
                      </View>
                      {yearShown(card.id) ? (
                        <View style={{ marginLeft: s(8), paddingHorizontal: s(10), paddingVertical: s(5), borderRadius: s(14), backgroundColor: 'rgba(255,210,31,0.16)', borderWidth: 1, borderColor: 'rgba(255,210,31,0.7)' }}>
                          <KText style={{ fontFamily: fonts.heavy, fontSize: s(16), color: kk.yellow }}>{card.year}</KText>
                        </View>
                      ) : null}
                    </KCard>
                  </Pressable>
                );
              })}
            </View>
            <KText style={{ ...small, marginHorizontal: s(18), marginTop: s(10), textAlign: 'right' }}>{round ? text(CHRONO_ORDER[round.kind].last) : ''} ↓</KText>
            <QuizHelpControls key={roundIndex} locale={locale} optionIds={revealOrder} correctAnswerId="" disabled={done} onFiftyFifty={(ids) => setRevealed(ids)} onRevealAnswer={lockOne} />
            {!done ? (
              <View style={{ marginHorizontal: s(15), marginTop: s(14), opacity: allPlaced ? 1 : 0.4 }} pointerEvents={allPlaced ? 'auto' : 'none'}>
                <YellowButton label={text(CHRONO_TEXT.confirm)} onPress={confirm} />
              </View>
            ) : null}
          </>
        ) : (
          <QuizResult locale={locale} overlay={null} bonus={null} saveFailedText={saveFailed ? `${copy.saveFailed} (${saveReason})` : null} title={t.resultTitle} scoreLabel={t.resultScore} correct={solvedCount} total={total} points={totalPoints} pointsLabel={t.pointsLabel} xp={calculateQuizXp(solvedCount)} correctLabel={t.correctAnswers} playAgainLabel={t.playAgain} homeLabel={t.backHome} onPlayAgain={restart} onHome={handleBack} />
        )}
      </QuizFrame>
      <QuizCountdown key={countdownKey} locale={locale} onComplete={() => undefined} />
    </>
  );
}
