import type { SupportedLocale } from '../i18n/locales';

export type Localized = Record<SupportedLocale, string>;
export type QuizMode = 'player' | 'club' | 'stadium' | 'career';

/** Daily challenge shown on Home and Sfide. Every optional field can be omitted. */
export type DailyChallenge = {
  title: Localized;
  /** Extra line under the title (optional). */
  subtitle?: Localized;
  rewardXp?: number;
  /** Shown in Sfide as "0 / 1". */
  progress?: { current: number; total: number };
  /** Quiz mode opened by "GIOCA ORA". */
  mode: QuizMode;
};

/** What a mission counts, taken from the quizzes completed this week. */
export type MissionMetric = 'quizzes' | 'correctAnswers' | 'playerCorrect';

export type MissionIcon = 'trophy' | 'scout' | 'fire';

/** Weekly mission: the list can hold any number of items. */
export type Mission = {
  id: string;
  title: Localized;
  description: Localized;
  current: number;
  target: number;
  rewardXp: number;
  icon: MissionIcon;
  /** When set, `current` is replaced by the real weekly count of this metric. */
  metric?: MissionMetric;
  /** Quiz mode opened when the mission is tapped. Without it the player lands on Gioca to pick a mode. */
  mode?: QuizMode;
  /** Progress bar colour. */
  accent?: 'yellow' | 'green';
};

export function pickText(text: Localized, locale: SupportedLocale): string {
  return text[locale] ?? text.en;
}

// ---------------------------------------------------------------------------
// SAMPLE DATA from the mockup. Replace with real data (backend / Firestore).
// XP rewards are display-only: awarding them must be validated by a trusted backend.
// ---------------------------------------------------------------------------
export const SAMPLE_DAILY_CHALLENGE: DailyChallenge = {
  title: {
    it: 'Indovina il bomber misterioso',
    en: 'Guess the mystery striker',
    es: 'Adivina al goleador misterioso',
    fr: 'Devine le buteur mystère',
    de: 'Errate den geheimen Torjäger',
  },
  rewardXp: 50,
  progress: { current: 0, total: 1 },
  mode: 'player',
};

export const SAMPLE_WEEKLY_MISSIONS: Mission[] = [
  {
    id: 'quiz-master', icon: 'trophy', metric: 'quizzes', accent: 'yellow', current: 3, target: 5, rewardXp: 30,
    title: { it: 'Quiz Master', en: 'Quiz Master', es: 'Maestro del quiz', fr: 'Maître du quiz', de: 'Quiz-Meister' },
    description: { it: 'Completa 5 quiz', en: 'Complete 5 quizzes', es: 'Completa 5 quiz', fr: 'Termine 5 quiz', de: 'Schließe 5 Quiz ab' },
  },
  {
    id: 'scout', icon: 'scout', metric: 'playerCorrect', accent: 'green', current: 1, target: 3, rewardXp: 20,
    title: { it: 'Occhio da Scout', en: 'Scout’s Eye', es: 'Ojo de ojeador', fr: 'Œil de recruteur', de: 'Scout-Blick' },
    description: { it: 'Individua 3 giocatori', en: 'Spot 3 players', es: 'Identifica 3 jugadores', fr: 'Repère 3 joueurs', de: 'Erkenne 3 Spieler' },
  },
  {
    id: 'always-on', icon: 'fire', metric: 'correctAnswers', accent: 'yellow', current: 2, target: 7, rewardXp: 30,
    title: { it: 'Sempre in campo', en: 'Always on the pitch', es: 'Siempre en el campo', fr: 'Toujours sur le terrain', de: 'Immer auf dem Platz' },
    description: { it: 'Ottieni 7 risposte corrette', en: 'Get 7 correct answers', es: 'Consigue 7 respuestas correctas', fr: 'Obtiens 7 bonnes réponses', de: 'Erziele 7 richtige Antworten' },
  },
];
