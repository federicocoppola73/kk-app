import { useWindowDimensions } from 'react-native';

/** Palette of the "Kit & Kick" 2026 UI (Home, Sfide, Gioca). Sampled from the approved mockup. */
export const kk = {
  bgTop: '#04284E',
  bgMid: '#002E60',
  bgLow: '#012047',
  bgBottom: '#011630',
  card: '#0A2D56',
  cardDark: '#07224A',
  cardBorder: 'rgba(96,150,215,0.38)',
  tabBar: '#001C3C',
  tabBorder: 'rgba(110,165,230,0.40)',
  yellow: '#FFD21F',
  yellowTop: '#FFDC23',
  yellowBottom: '#F7B904',
  navyText: '#0A1A4D',
  white: '#FFFFFF',
  muted: '#A0AAC0',
  soft: '#C9D9EE',
  green: '#6BE624',
  greenBadgeA: '#4FB01C',
  greenBadgeB: '#058C42',
  track: '#06223E',
} as const;

/** Font families loaded in App.tsx (Barlow family, closest match to the mockup lettering). */
export const fonts = {
  semi: 'BarlowSemiCondensed_600SemiBold',
  semiItalic: 'BarlowSemiCondensed_600SemiBold_Italic',
  bold: 'BarlowSemiCondensed_700Bold',
  boldItalic: 'BarlowSemiCondensed_700Bold_Italic',
  heavy: 'BarlowSemiCondensed_800ExtraBold',
  heavyItalic: 'BarlowSemiCondensed_800ExtraBold_Italic',
  condBold: 'BarlowCondensed_700Bold',
  condHeavy: 'BarlowCondensed_800ExtraBold',
  condHeavyItalic: 'BarlowCondensed_800ExtraBold_Italic',
  condBlackItalic: 'BarlowCondensed_900Black_Italic',
} as const;

/** The mockup is designed on a 393 pt wide screen: everything scales proportionally from there. */
const DESIGN_WIDTH = 393;
export function useS(): (n: number) => number {
  const { width } = useWindowDimensions();
  const factor = Math.min(Math.max(width / DESIGN_WIDTH, 0.8), 1.3);
  return (n: number) => Math.round(n * factor * 100) / 100;
}
