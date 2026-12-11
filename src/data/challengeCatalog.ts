import type { SupportedLocale } from '../i18n/locales';
import type { DailyChallenge, Localized, Mission, MissionIcon, MissionMetric, QuizMode } from './challenges';

/**
 * Catalogue of daily challenges and weekly missions.
 * The challenge of the day and the missions of the week are picked from this catalogue
 * by the date alone, so every player sees the same ones and nothing has to be updated by hand.
 * To add a challenge, add a line to DAILY_TEMPLATES / WEEKLY_TEMPLATES.
 * Rewards must stay between 1 and 100 XP (firestore.rules).
 */

const LOCALES: SupportedLocale[] = ['it', 'en', 'es', 'fr', 'de'];
const forEachLocale = (fn: (l: SupportedLocale) => string): Localized => Object.fromEntries(LOCALES.map((l) => [l, fn(l)])) as Localized;

// ---------------------------------------------------------------------------
// Conditions
// ---------------------------------------------------------------------------
export type ChallengeCondition = { minCorrect?: number; minPoints?: number; noHints?: boolean };
export type RoundOutcome = { correctAnswers: number; points: number; hintsUsed: number };

export function meetsCondition(c: ChallengeCondition, r: RoundOutcome): boolean {
  return (c.minCorrect == null || r.correctAnswers >= c.minCorrect)
    && (c.minPoints == null || r.points >= c.minPoints)
    && (!c.noHints || r.hintsUsed === 0);
}

const CONDITION_TEXT = {
  correct: {
    it: (n: number) => `Almeno ${n} risposte corrette`, en: (n: number) => `At least ${n} correct answers`,
    es: (n: number) => `Al menos ${n} respuestas correctas`, fr: (n: number) => `Au moins ${n} bonnes réponses`,
    de: (n: number) => `Mindestens ${n} richtige Antworten`,
  },
  perfect: { it: 'Round perfetto: 10 su 10', en: 'Perfect round: 10 out of 10', es: 'Ronda perfecta: 10 de 10', fr: 'Manche parfaite : 10 sur 10', de: 'Perfekte Runde: 10 von 10' },
  points: {
    it: (n: number) => `Almeno ${n} punti`, en: (n: number) => `At least ${n} points`, es: (n: number) => `Al menos ${n} puntos`,
    fr: (n: number) => `Au moins ${n} points`, de: (n: number) => `Mindestens ${n} Punkte`,
  },
  noHints: { it: 'Senza aiuti', en: 'No hints', es: 'Sin ayudas', fr: 'Sans aides', de: 'Ohne Hilfen' },
} as const;

export function conditionText(c: ChallengeCondition, locale: SupportedLocale): string {
  const parts: string[] = [];
  if (c.minCorrect != null) parts.push(c.minCorrect >= 10 ? CONDITION_TEXT.perfect[locale] : CONDITION_TEXT.correct[locale](c.minCorrect));
  if (c.minPoints != null) parts.push(CONDITION_TEXT.points[locale](c.minPoints));
  if (c.noHints) parts.push(CONDITION_TEXT.noHints[locale]);
  return parts.join(' · ');
}

const SHORT_TEXT = {
  correct: { it: (n: number) => `${n}+ corrette`, en: (n: number) => `${n}+ correct`, es: (n: number) => `${n}+ aciertos`, fr: (n: number) => `${n}+ bonnes`, de: (n: number) => `${n}+ richtige` },
  points: { it: (n: number) => `${n}+ punti`, en: (n: number) => `${n}+ pts`, es: (n: number) => `${n}+ pts`, fr: (n: number) => `${n}+ pts`, de: (n: number) => `${n}+ Pkt.` },
} as const;

/** Compact version of conditionText for one-line spots. */
export function conditionTextShort(c: ChallengeCondition, locale: SupportedLocale): string {
  const parts: string[] = [];
  if (c.minCorrect != null) parts.push(c.minCorrect >= 10 ? '10/10' : SHORT_TEXT.correct[locale](c.minCorrect));
  if (c.minPoints != null) parts.push(SHORT_TEXT.points[locale](c.minPoints));
  if (c.noHints) parts.push(CONDITION_TEXT.noHints[locale]);
  return parts.join(' · ');
}

// ---------------------------------------------------------------------------
// Daily challenges
// ---------------------------------------------------------------------------
export type DailyTemplate = { id: string; mode: QuizMode; condition: ChallengeCondition; rewardXp: number };

/** Premi della sfida del giorno per livello di difficolta (restano sotto il terzo posto del torneo settimanale, 50 XP). */
export const DAILY_REWARD_XP = { easy: 15, medium: 20, hard: 25 } as const;

export const DAILY_TEMPLATES: DailyTemplate[] = [
  { id: 'player-7', mode: 'player', condition: { minCorrect: 7 }, rewardXp: DAILY_REWARD_XP.easy },
  { id: 'club-7', mode: 'club', condition: { minCorrect: 7 }, rewardXp: DAILY_REWARD_XP.easy },
  { id: 'stadium-7', mode: 'stadium', condition: { minCorrect: 7 }, rewardXp: DAILY_REWARD_XP.easy },
  { id: 'career-6', mode: 'career', condition: { minCorrect: 6 }, rewardXp: DAILY_REWARD_XP.easy },
  { id: 'player-5-nohints', mode: 'player', condition: { minCorrect: 5, noHints: true }, rewardXp: DAILY_REWARD_XP.medium },
  { id: 'club-5-nohints', mode: 'club', condition: { minCorrect: 5, noHints: true }, rewardXp: DAILY_REWARD_XP.medium },
  { id: 'stadium-5-nohints', mode: 'stadium', condition: { minCorrect: 5, noHints: true }, rewardXp: DAILY_REWARD_XP.medium },
  { id: 'career-5-nohints', mode: 'career', condition: { minCorrect: 5, noHints: true }, rewardXp: DAILY_REWARD_XP.medium },
  { id: 'player-9', mode: 'player', condition: { minCorrect: 9 }, rewardXp: DAILY_REWARD_XP.hard },
  { id: 'club-9', mode: 'club', condition: { minCorrect: 9 }, rewardXp: DAILY_REWARD_XP.hard },
  { id: 'stadium-8', mode: 'stadium', condition: { minCorrect: 8 }, rewardXp: DAILY_REWARD_XP.medium },
  { id: 'career-8', mode: 'career', condition: { minCorrect: 8 }, rewardXp: DAILY_REWARD_XP.medium },
  { id: 'coach-6', mode: 'coach', condition: { minCorrect: 6 }, rewardXp: DAILY_REWARD_XP.easy },
  { id: 'coach-5-nohints', mode: 'coach', condition: { minCorrect: 5, noHints: true }, rewardXp: DAILY_REWARD_XP.medium },
  { id: 'coach-8', mode: 'coach', condition: { minCorrect: 8 }, rewardXp: DAILY_REWARD_XP.medium },
  { id: 'competition-6', mode: 'competition', condition: { minCorrect: 6 }, rewardXp: DAILY_REWARD_XP.easy },
  { id: 'competition-5-nohints', mode: 'competition', condition: { minCorrect: 5, noHints: true }, rewardXp: DAILY_REWARD_XP.medium },
  { id: 'competition-8', mode: 'competition', condition: { minCorrect: 8 }, rewardXp: DAILY_REWARD_XP.medium },
  { id: 'player-points', mode: 'player', condition: { minCorrect: 6, minPoints: 900 }, rewardXp: DAILY_REWARD_XP.medium },
  { id: 'player-perfect', mode: 'player', condition: { minCorrect: 10 }, rewardXp: DAILY_REWARD_XP.hard },
];

const DAILY_TITLES: Record<QuizMode, Localized> = {
  player: { it: 'Il giocatore misterioso', en: 'The mystery player', es: 'El jugador misterioso', fr: 'Le joueur mystère', de: 'Der geheime Spieler' },
  club: { it: 'Riconosci i club', en: 'Spot the clubs', es: 'Reconoce los clubes', fr: 'Reconnais les clubs', de: 'Erkenne die Vereine' },
  stadium: { it: 'Riconosci gli stadi', en: 'Spot the stadiums', es: 'Reconoce los estadios', fr: 'Reconnais les stades', de: 'Erkenne die Stadien' },
  career: { it: 'Ricostruisci la carriera', en: 'Rebuild the career', es: 'Reconstruye la carrera', fr: 'Reconstitue la carrière', de: 'Rekonstruiere die Karriere' },
  competition: { it: 'Riconosci le nazionali', en: 'Spot the national teams', es: 'Reconoce las selecciones', fr: 'Reconnais les sélections', de: 'Erkenne die Nationalmannschaften' },
  coach: { it: 'Il mister misterioso', en: 'The mystery coach', es: 'El entrenador misterioso', fr: 'L’entraîneur mystère', de: 'Der geheime Trainer' },
};

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

function dayBefore(dayKey: string): string {
  const [y, m, d] = dayKey.split('-').map(Number);
  const date = new Date(y, m - 1, d - 1);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** The daily challenge for a day ("YYYY-MM-DD"): never the same two days in a row. */
export function pickDailyTemplate(dayKey: string): DailyTemplate {
  const n = DAILY_TEMPLATES.length;
  let index = hash(`daily:${dayKey}`) % n;
  if (index === hash(`daily:${dayBefore(dayKey)}`) % n) index = (index + 1) % n;
  return DAILY_TEMPLATES[index];
}

export function buildDailyChallenge(template: DailyTemplate, done: boolean): DailyChallenge {
  return {
    title: DAILY_TITLES[template.mode],
    subtitle: forEachLocale((l) => conditionText(template.condition, l)),
    subtitleShort: forEachLocale((l) => conditionTextShort(template.condition, l)),
    rewardXp: template.rewardXp,
    progress: { current: done ? 1 : 0, total: 1 },
    mode: template.mode,
  };
}

// ---------------------------------------------------------------------------
// Weekly missions
// ---------------------------------------------------------------------------
type WeeklyTemplate = { metric: MissionMetric; target: number; rewardXp: number; mode?: QuizMode };

/** One mission is picked from each group every week, so the three missions are always different in kind. */
const WEEKLY_GROUPS: WeeklyTemplate[][] = [
  [ // volume
    { metric: 'quizzes', target: 5, rewardXp: 30 },
    { metric: 'quizzes', target: 8, rewardXp: 50 },
    { metric: 'correctAnswers', target: 25, rewardXp: 30 },
    { metric: 'correctAnswers', target: 40, rewardXp: 50 },
  ],
  [ // one mode
    { metric: 'playerCorrect', target: 15, rewardXp: 30, mode: 'player' },
    { metric: 'clubCorrect', target: 15, rewardXp: 30, mode: 'club' },
    { metric: 'stadiumCorrect', target: 15, rewardXp: 30, mode: 'stadium' },
    { metric: 'careerCorrect', target: 12, rewardXp: 30, mode: 'career' },
    { metric: 'coachCorrect', target: 12, rewardXp: 30, mode: 'coach' },
    { metric: 'competitionCorrect', target: 12, rewardXp: 30, mode: 'competition' },
  ],
  [ // skill
    { metric: 'goodRounds', target: 3, rewardXp: 40 },
    { metric: 'perfectRounds', target: 1, rewardXp: 60 },
    { metric: 'distinctModes', target: 3, rewardXp: 40 },
    { metric: 'noHintRounds', target: 2, rewardXp: 40 },
  ],
];

const METRIC_INFO: Record<MissionMetric, { icon: MissionIcon; title: Localized; text: (l: SupportedLocale, n: number) => string }> = {
  quizzes: {
    icon: 'trophy', title: { it: 'Quiz Master', en: 'Quiz Master', es: 'Maestro del quiz', fr: 'Maître du quiz', de: 'Quiz-Meister' },
    text: (l, n) => ({ it: `Completa ${n} quiz`, en: `Complete ${n} quizzes`, es: `Completa ${n} quiz`, fr: `Termine ${n} quiz`, de: `Schließe ${n} Quiz ab` })[l],
  },
  correctAnswers: {
    icon: 'fire', title: { it: 'Sempre in campo', en: 'Always on the pitch', es: 'Siempre en el campo', fr: 'Toujours sur le terrain', de: 'Immer auf dem Platz' },
    text: (l, n) => ({ it: `${n} risposte corrette`, en: `${n} correct answers`, es: `${n} respuestas correctas`, fr: `${n} bonnes réponses`, de: `${n} richtige Antworten` })[l],
  },
  playerCorrect: {
    icon: 'scout', title: { it: 'Occhio da Scout', en: 'Scout’s Eye', es: 'Ojo de ojeador', fr: 'Œil de recruteur', de: 'Scout-Blick' },
    text: (l, n) => ({ it: `Individua ${n} giocatori`, en: `Spot ${n} players`, es: `Identifica ${n} jugadores`, fr: `Repère ${n} joueurs`, de: `Erkenne ${n} Spieler` })[l],
  },
  clubCorrect: {
    icon: 'trophy', title: { it: 'Esperto di club', en: 'Club Expert', es: 'Experto en clubes', fr: 'Expert des clubs', de: 'Vereinskenner' },
    text: (l, n) => ({ it: `Riconosci ${n} club`, en: `Spot ${n} clubs`, es: `Reconoce ${n} clubes`, fr: `Reconnais ${n} clubs`, de: `Erkenne ${n} Vereine` })[l],
  },
  stadiumCorrect: {
    icon: 'scout', title: { it: 'Giro degli stadi', en: 'Stadium Tour', es: 'Gira de estadios', fr: 'Tour des stades', de: 'Stadiontour' },
    text: (l, n) => ({ it: `Riconosci ${n} stadi`, en: `Spot ${n} stadiums`, es: `Reconoce ${n} estadios`, fr: `Reconnais ${n} stades`, de: `Erkenne ${n} Stadien` })[l],
  },
  careerCorrect: {
    icon: 'fire', title: { it: 'Storico di carriera', en: 'Career Historian', es: 'Historiador de carreras', fr: 'Historien de carrière', de: 'Karriere-Historiker' },
    text: (l, n) => ({ it: `Ricostruisci ${n} carriere`, en: `Rebuild ${n} careers`, es: `Reconstruye ${n} carreras`, fr: `Reconstitue ${n} carrières`, de: `Rekonstruiere ${n} Karrieren` })[l],
  },
  coachCorrect: {
    icon: 'scout', title: { it: 'Occhio da Mister', en: 'Coach’s Eye', es: 'Ojo de entrenador', fr: 'Œil d’entraîneur', de: 'Trainer-Blick' },
    text: (l, n) => ({ it: `Riconosci ${n} allenatori`, en: `Spot ${n} coaches`, es: `Reconoce ${n} entrenadores`, fr: `Reconnais ${n} entraîneurs`, de: `Erkenne ${n} Trainer` })[l],
  },
  competitionCorrect: {
    icon: 'trophy', title: { it: 'Giro del mondo', en: 'World Tour', es: 'Vuelta al mundo', fr: 'Tour du monde', de: 'Weltreise' },
    text: (l, n) => ({ it: `Riconosci ${n} nazionali`, en: `Spot ${n} national teams`, es: `Reconoce ${n} selecciones`, fr: `Reconnais ${n} sélections`, de: `Erkenne ${n} Nationalmannschaften` })[l],
  },
  goodRounds: {
    icon: 'trophy', title: { it: 'Round solidi', en: 'Solid Rounds', es: 'Rondas sólidas', fr: 'Manches solides', de: 'Starke Runden' },
    text: (l, n) => ({ it: `${n} round da 7+ corrette`, en: `${n} rounds with 7+ correct`, es: `${n} rondas con 7+ aciertos`, fr: `${n} manches à 7+ bonnes`, de: `${n} Runden mit 7+ richtigen` })[l],
  },
  perfectRounds: {
    icon: 'fire', title: { it: 'Perfezionista', en: 'Perfectionist', es: 'Perfeccionista', fr: 'Perfectionniste', de: 'Perfektionist' },
    text: (l, n) => ({ it: `${n} round perfetto (10/10)`, en: `${n} perfect round (10/10)`, es: `${n} ronda perfecta (10/10)`, fr: `${n} manche parfaite (10/10)`, de: `${n} perfekte Runde (10/10)` })[l],
  },
  distinctModes: {
    icon: 'scout', title: { it: 'Giocatore completo', en: 'All-rounder', es: 'Jugador completo', fr: 'Joueur complet', de: 'Allrounder' },
    text: (l, n) => ({ it: `Gioca ${n} modalità diverse`, en: `Play ${n} different modes`, es: `Juega ${n} modos distintos`, fr: `Joue ${n} modes différents`, de: `Spiele ${n} Modi` })[l],
  },
  noHintRounds: {
    icon: 'trophy', title: { it: 'Senza rete', en: 'No safety net', es: 'Sin red', fr: 'Sans filet', de: 'Ohne Netz' },
    text: (l, n) => ({ it: `${n} round senza aiuti`, en: `${n} rounds, no hints`, es: `${n} rondas sin ayudas`, fr: `${n} manches sans aides`, de: `${n} Runden ohne Hilfen` })[l],
  },
};

/** Missions of the week identified by its Monday ("YYYY-MM-DD"). `current` is filled in by the caller. */
export function pickWeeklyMissions(week: string): Mission[] {
  return WEEKLY_GROUPS.map((group, g) => {
    const template = group[hash(`weekly:${week}:${g}`) % group.length];
    const info = METRIC_INFO[template.metric];
    return {
      id: `${template.metric.toLowerCase()}-${template.target}`,
      title: info.title,
      description: forEachLocale((l) => info.text(l, template.target)),
      current: 0,
      target: template.target,
      rewardXp: template.rewardXp,
      icon: info.icon,
      metric: template.metric,
      mode: template.mode,
      accent: g === 1 ? 'green' : 'yellow',
    } satisfies Mission;
  });
}
