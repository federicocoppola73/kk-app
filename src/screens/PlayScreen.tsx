import React from 'react';
import { Image, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { kk, fonts, useS } from '../theme/kk';
import type { SupportedLocale } from '../i18n/locales';
import { kkCopy } from '../i18n/kkCopy';
import type { QuizMode } from '../data/challenges';

export type ChronoPlayMode = 'chrono-player' | 'chrono-venue';
export type PlayMode = QuizMode | ChronoPlayMode;
import KKScreen from '../components/kk/KKScreen';
import { img } from '../components/kk/images';
import { Art, KText, ScreenHeaderBack } from '../components/kk/parts';
import type { TabKey } from '../components/kk/TabBar';
import type { HintCounts } from './HomeScreen';

type Props = {
  locale: SupportedLocale;
  hints: HintCounts;
  onStartMode: (mode: PlayMode) => void;
  onBack: () => void;
  onTabPress: (tab: TabKey) => void;
};

const modes: { mode: PlayMode; lines: string[]; art: number; border: string; ratio: number }[] = [
  { mode: 'player', lines: ['PLAYER', 'ID'], art: img.modePlayer, border: 'rgba(120,200,255,0.9)', ratio: 0.96 },
  { mode: 'club', lines: ['CLUB', 'ID'], art: img.modeClub, border: 'rgba(150,235,90,0.9)', ratio: 0.96 },
  { mode: 'stadium', lines: ['STADIUM', 'ID'], art: img.modeStadium, border: 'rgba(255,205,70,0.9)', ratio: 1.03 },
  { mode: 'career', lines: ['CAREER', 'PATH'], art: img.modeCareer, border: 'rgba(205,150,255,0.9)', ratio: 1.03 },
  { mode: 'coach', lines: ['COACH', 'PATH'], art: img.modeCoach, border: 'rgba(255,160,70,0.9)', ratio: 1.03 },
  { mode: 'competition', lines: ['CUP', 'ID'], art: img.modeCompetition, border: 'rgba(70,225,225,0.9)', ratio: 1.03 },
  { mode: 'chrono-player', lines: ['CHRONO', 'PLAYER'], art: img.modeChronoPlayer, border: 'rgba(120,200,255,0.9)', ratio: 0.96 },
  { mode: 'chrono-venue', lines: ['CHRONO', 'CLUB &', 'STADIUM'], art: img.modeChronoVenue, border: 'rgba(150,235,90,0.9)', ratio: 0.96 },
];

export default function PlayScreen({ locale, hints, onStartMode, onBack, onTabPress }: Props) {
  const s = useS();
  const { width: screenWidth } = useWindowDimensions();
  // Grid of two tiles per row (four rows with the two Chrono modes: the screen scrolls); an odd last tile is centred with the same width.
  const tileWidth = Math.min(s(146), (screenWidth - 2 * s(17) - s(12)) / 2);
  const t = kkCopy[locale];
  const backdrop = (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Image source={img.bgGiocaTop} resizeMode="cover" style={{ position: 'absolute', left: 0, top: s(-6), width: '100%', height: s(252) }} />
      <LinearGradient colors={[kk.bgTop, 'rgba(4,40,78,0)']} style={{ position: 'absolute', left: 0, right: 0, top: s(-10), height: s(46) }} />
      <LinearGradient colors={['rgba(1,32,71,0)', kk.bgLow]} style={{ position: 'absolute', left: 0, right: 0, top: s(206), height: s(44) }} />
    </View>
  );
  const rows: (typeof modes)[number][][] = [];
  for (let i = 0; i < modes.length; i += 2) rows.push(modes.slice(i, i + 2));

  return (
    <KKScreen locale={locale} activeTab="play" onTabPress={onTabPress} backdrop={backdrop}>
      <View style={{ height: s(50), marginTop: s(2), flexDirection: 'row', alignItems: 'center', paddingHorizontal: s(10) }}>
        <ScreenHeaderBack onPress={onBack} label={t.back} />
        <KText numberOfLines={1} style={{ flex: 1, textAlign: 'center', fontFamily: fonts.condHeavy, fontSize: s(27), color: kk.white, letterSpacing: 0.3, textShadowColor: 'rgba(0,0,0,0.45)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 3 }}>{t.playTitle}</KText>
        <View style={{ width: s(40) }} />
      </View>

      {/* big title: original lettering for Italian, live text elsewhere */}
      <View style={{ height: s(108), alignItems: 'center', justifyContent: 'center', marginTop: s(-2) }}>
        {locale === 'it' ? (
          <Image source={img.titleMomentIt} resizeMode="contain" style={{ width: s(202), height: s(108) }} />
        ) : (
          <View style={{ transform: [{ rotate: '-4deg' }], alignItems: 'center' }}>
            <KText style={{ fontFamily: fonts.condBlackItalic, fontSize: s(30), color: '#DCEBFF', textShadowColor: 'rgba(20,70,150,0.9)', textShadowOffset: { width: 0, height: 3 }, textShadowRadius: 4 }}>{t.momentTop}</KText>
            <KText style={{ fontFamily: fonts.condBlackItalic, fontSize: s(50), lineHeight: s(52), color: kk.yellow, textShadowColor: 'rgba(150,80,0,0.85)', textShadowOffset: { width: 0, height: 4 }, textShadowRadius: 4 }}>{t.momentBottom}</KText>
          </View>
        )}
      </View>

      <View style={{ marginTop: s(4), gap: s(12), alignItems: 'center' }}>
        {rows.map((row) => (
          <View key={row.map((m) => m.mode).join('-')} style={{ flexDirection: 'row', gap: s(12) }}>
            {row.map((item) => <ModeTile key={item.mode} s={s} item={item} width={tileWidth} onPress={() => onStartMode(item.mode)} />)}
          </View>
        ))}
      </View>

      {/* tagline */}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: s(12) }}>
        <Image source={img.boltLeft} resizeMode="contain" style={{ width: s(46), height: s(18) }} />
        <KText numberOfLines={1} style={{ flexShrink: 1, fontFamily: fonts.semiItalic, fontSize: s(20), color: '#DCE8F8', marginHorizontal: s(8) }}>{t.tagline}</KText>
        <Image source={img.boltRight} resizeMode="contain" style={{ width: s(46), height: s(18) }} />
      </View>

      {/* hints pill */}
      <LinearGradient colors={['rgba(14,48,92,0.95)', 'rgba(8,32,66,0.95)']} style={{ marginHorizontal: s(30), marginTop: s(9), height: s(44), borderRadius: s(22), borderWidth: 1, borderColor: 'rgba(96,150,215,0.40)', flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
        <KText numberOfLines={1} style={{ fontFamily: fonts.bold, fontSize: s(16), color: kk.white }}>{t.hintsLabel}</KText>
        <Image source={img.iconScissors} resizeMode="contain" style={{ width: s(24), height: s(24), marginLeft: s(9) }} />
        <KText style={{ fontFamily: fonts.bold, fontSize: s(16), color: kk.white, marginLeft: s(4) }}>50/50 × {hints.fiftyFifty}</KText>
        <View style={{ width: 1.5, height: s(22), backgroundColor: 'rgba(255,255,255,0.85)', marginHorizontal: s(10) }} />
        <Image source={img.iconBulb} resizeMode="contain" style={{ width: s(24), height: s(24) }} />
        <KText style={{ fontFamily: fonts.bold, fontSize: s(16), color: kk.white, marginLeft: s(4) }}>{t.hintAnswer.charAt(0) + t.hintAnswer.slice(1).toLowerCase()} × {hints.revealAnswer}</KText>
      </LinearGradient>
    </KKScreen>
  );
}

function ModeTile({ s, item, onPress, width }: { s: (n: number) => number; item: (typeof modes)[number]; onPress: () => void; width: number }) {
  const k = width / s(172.5);   // the tile was designed 172.5 pt wide: texts and margins follow its size
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={item.lines.join(' ')} style={({ pressed }) => [{ width, aspectRatio: item.ratio }, { opacity: pressed ? 0.88 : 1 }]}>
      <View style={{ flex: 1, borderRadius: s(26 * k), borderWidth: 2, borderColor: item.border, overflow: 'hidden', shadowColor: '#000', shadowOpacity: 0.4, shadowRadius: 8, shadowOffset: { width: 0, height: 5 } }}>
        <View style={{ flex: 1 }}>
          <Art source={item.art} resizeMode="stretch" />
          <View style={{ position: 'absolute', left: s(10), right: s(10), top: '58%', bottom: s(6 * k), alignItems: 'center', justifyContent: 'center' }}>
            {item.lines.map((line) => (
              <KText key={line} numberOfLines={1} adjustsFontSizeToFit style={{ fontFamily: fonts.condHeavyItalic, fontSize: s(29 * k * (item.lines.length > 2 ? 0.68 : 1)), lineHeight: s(32 * k * (item.lines.length > 2 ? 0.68 : 1)), color: kk.white, textShadowColor: 'rgba(0,0,0,0.55)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 3 }}>{line}</KText>
            ))}
          </View>
        </View>
      </View>
    </Pressable>
  );
}
