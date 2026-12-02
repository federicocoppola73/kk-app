import React from 'react';
import type { SupportedLocale } from '../i18n/locales';
import type { DailyTemplate } from '../data/challengeCatalog';
import type { DuelRun } from '../services/duels';
import CareerQuizScreen from './CareerQuizScreen';

type Props = { locale: SupportedLocale; onBack: () => void; daily?: DailyTemplate | null; duel?: DuelRun | null };

/** Coach Path: same game as Career Path, with the careers of coaches (clubs and national teams). */
export default function CoachQuizScreen(props: Props) {
  return <CareerQuizScreen {...props} variant="coach" />;
}
