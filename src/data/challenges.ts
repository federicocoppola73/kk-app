import type { SupportedLocale } from '../i18n/locales';

export type Localized = Record<SupportedLocale, string>;
export type QuizMode = 'player' | 'club' | 'stadium' | 'career' | 'coach' | 'competition';

/** Daily challenge shown on Home and Sfide. Every optional field can be omitted. */
export type DailyChallenge = {
  title: Localized;
  /** Extra line under the title (optional). */
  subtitle?: Localized;
  /** One-line version of the subtitle for the compact Home card (falls back to `subtitle`). */
  subtitleShort?: Localized;
  rewardXp?: number;
  /** Shown in Sfide as "0 / 1". */
  progress?: { current: number; total: number };
  /** Quiz mode opened by "GIOCA ORA". */
  mode: QuizMode;
};

/** What a mission counts, taken from the quizzes completed this week. */
export type MissionMetric =
  | 'quizzes' | 'correctAnswers'
  | 'playerCorrect' | 'clubCorrect' | 'stadiumCorrect' | 'careerCorrect' | 'coachCorrect' | 'competitionCorrect'
  | 'goodRounds' | 'perfectRounds' | 'distinctModes' | 'noHintRounds';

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
