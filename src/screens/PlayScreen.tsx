import React from 'react';
import { Image, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { kk, fonts, useS } from '../theme/kk';
import type { SupportedLocale } from '../i18n/locales';
import { kkCopy } from '../i18n/kkCopy';
import type { QuizMode } from '../data/challenges';
import KKScreen from '../components/kk/KKScreen';
import { img } from '../components/kk/images';
import { Art, KText, ScreenHeaderBack } from '../components/kk/parts';
import type { TabKey } from '../components/kk/TabBar';
import type { HintCounts } from './HomeScreen';

type Props = {
  locale: SupportedLocale;
  hints: HintCounts;
  onStartMode: (mode: QuizMode) => void;
  onBack: () => void;
  onTabPress: (tab: TabKey) => void;
};

const modes: { mode: QuizMode; lines: [string, string]; art: number; border: string; ratio: number }[] = [
  { mode: 'player', lines: ['PLAYER', 'ID'], art: img.modePlayer, border: 'rgba(120,200,255,0.9)', ratio: 0.96 },
  { mode: 'club', lines: ['CLUB', 'ID'], art: img.modeClub, border: 'rgba(150,235,90,0.9)', ratio: 0.96 },
  { mode: 'stadium', lines: ['STADIUM', 'ID'], art: img.modeStadium, border: 'rgba(255,205,70,0.9)', ratio: 1.03 },
  { mode: 'career', lines: ['CAREER', 'PATH'], art: img.modeCareer, border: 'rgba(205,150,255,0.9)', ratio: 1.03 },
  { mode: 'coach', lines: ['COACH', 'PATH'], art: img.modeCoach, border: 'rgba(255,160,70,0.9)', ratio: 1.03 },
];

export default function PlayScreen({ locale, hints, onStartMode, onBack, onTabPress }: Props) {
  const s = useS();
  const { width: screenWidth } = useWindowDimensions();
  // The fifth tile sits alone in the last row: same width as the others, centred.
  const tileWidth = (screenWidth - 2 * s(17) - s(14)) / 2;
  const t = kkCopy[locale];
  const backdrop = (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Image source={img.bgGiocaTop} resizeMode="cover" style={{ position: 'absolute', left: 0, top: s(-6), width: '100%', height: s(252) }} />
      <LinearGradient colors={[kk.bgTop, 'rgba(4,40,78,0)']} style={{ position: 'absolute', left: 0, right: 0, top: s(-10), height: s(46) }} />
      <LinearGradient colors={['rgba(1,32,71,0)', kk.bgLow]} style={{ position: 'absolute', left: 0, right: 0, top: s(206), height: s(44) }} />
    </View>
  );
  const row = (a: (typeof modes)[number], b: (typeof modes)[number]) => (
    <View style={{ flexDirection: 'row', gap: s(14) }}>
      <ModeTile s={s} item={a} onPress={() => onStartMode(a.mode)} />
      <ModeTile s={s} item={b} onPress={() => onStartMode(b.mode)} />
    </View>
  );

  return (
    <KKScreen locale={locale} activeTab="play" onTabPress={onTabPress} backdrop={backdrop}>
      <View style={{ height: s(50), marginTop: s(2), flexDirection: 'row', alignItems: 'center', paddingHorizontal: s(10) }}>
        <ScreenHeaderBack onPress={onBack} label={t.back} />
        <KText numberOfLines={1} style={{ flex: 1, textAlign: 'center', fontFamily: fonts.condHeavy, fontSize: s(27), color: kk.white, letterSpacing: 0.3, textShadowColor: 'rgba(0,0,0,0.45)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 3 }}>{t.playTitle}</KText>
        <View style={{ width: s(40) }} />
      </View>

      {/* big title: original lettering for Italian, live text elsewhere */}
      <View style={{ height: s(181), alignItems: 'center', justifyContent: 'center', marginTop: s(-2) }}>
        {locale === 'it' ? (
          <Image source={img.titleMomentIt} resizeMode="contain" style={{ width: s(337), height: s(180) }} />
        ) : (
          <View style={{ transform: [{ rotate: '-4deg' }], alignItems: 'center' }}>
            <KText style={{ fontFamily: fonts.condBlackItalic, fontSize: s(48), color: '#DCEBFF', textShadowColor: 'rgba(20,70,150,0.9)', textShadowOffset: { width: 0, height: 3 }, textShadowRadius: 4 }}>{t.momentTop}</KText>
            <KText style={{ fontFamily: fonts.condBlackItalic, fontSize: s(78), lineHeight: s(80), color: kk.yellow, textShadowColor: 'rgba(150,80,0,0.85)', textShadowOffset: { width: 0, height: 4 }, textShadowRadius: 4 }}>{t.momentBottom}</KText>
          </View>
        )}
      </View>

      <View style={{ marginHorizontal: s(17), marginTop: s(2), gap: s(14) }}>
        {row(modes[0], modes[1])}
        {row(modes[2], modes[3])}
        <View style={{ flexDirection: 'row', justifyContent: 'center' }}>
          <ModeTile s={s} item={modes[4]} width={tileWidth} onPress={() => onStartMode(modes[4].mode)} />
        </View>
      </View>

      {/* tagline */}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: s(15) }}>
        <Image source={img.boltLeft} resizeMode="contain" style={{ width: s(46), height: s(18) }} />
        <KText numberOfLines={1} style={{ flexShrink: 1, fontFamily: fonts.semiItalic, fontSize: s(20), color: '#DCE8F8', marginHorizontal: s(8) }}>{t.tagline}</KText>
        <Image source={img.boltRight} resizeMode="contain" style={{ width: s(46), height: s(18) }} />
      </View>

      {/* hints pill */}
      <LinearGradient colors={['rgba(14,48,92,0.95)', 'rgba(8,32,66,0.95)']} style={{ marginHorizontal: s(30), marginTop: s(12), height: s(46), borderRadius: s(23), borderWidth: 1, borderColor: 'rgba(96,150,215,0.40)', flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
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

function ModeTile({ s, item, onPress, width }: { s: (n: number) => number; item: (typeof modes)[number]; onPress: () => void; width?: number }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={item.lines.join(' ')} style={({ pressed }) => [width ? { width, aspectRatio: item.ratio } : { flex: 1, aspectRatio: item.ratio }, { opacity: pressed ? 0.88 : 1 }]}>
      <View style={{ flex: 1, borderRadius: s(26), borderWidth: 2, borderColor: item.border, overflow: 'hidden', shadowColor: '#000', shadowOpacity: 0.4, shadowRadius: 8, shadowOffset: { width: 0, height: 5 } }}>
        <View style={{ flex: 1 }}>
          <Art source={item.art} resizeMode="stretch" />
          <View style={{ position: 'absolute', left: s(14), right: s(14), top: '58%', bottom: s(8), alignItems: 'center', justifyContent: 'center' }}>
            {item.lines.map((line) => (
              <KText key={line} style={{ fontFamily: fonts.condHeavyItalic, fontSize: s(29), lineHeight: s(32), color: kk.white, textShadowColor: 'rgba(0,0,0,0.55)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 3 }}>{line}</KText>
            ))}
          </View>
        </View>
      </View>
    </Pressable>
  );
}
