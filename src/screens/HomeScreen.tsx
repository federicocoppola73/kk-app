import React, { useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { kk, fonts, useS } from '../theme/kk';
import type { SupportedLocale } from '../i18n/locales';
import { kkCopy } from '../i18n/kkCopy';
import { pickText, type DailyChallenge, type QuizMode } from '../data/challenges';
import { levelProgress } from '../utils/level';
import { levelTitle } from '../utils/levelTitle';
import { formatNumber } from '../utils/format';
import KKScreen from '../components/kk/KKScreen';
import { img } from '../components/kk/images';
import { Art, Chevron, DailyBadge, DoneButton, KText, PlayButton, Star } from '../components/kk/parts';
import type { TabKey } from '../components/kk/TabBar';
import TodayModal from '../components/kk/TodayModal';
import LevelsModal from '../components/kk/LevelsModal';

export type HintCounts = { fiftyFifty: number; revealAnswer: number };

type Props = {
  locale: SupportedLocale;
  xp: number | null;
  level: number | null;
  hints: HintCounts;
  /** Null hides the daily-challenge card. */
  dailyChallenge: DailyChallenge | null;
  /** True once today's daily challenge has been completed. */
  dailyDone?: boolean;
  onPlayDaily: (mode: QuizMode) => void;
  onOpenSettings: () => void;
  onTabPress: (tab: TabKey) => void;
};

export default function HomeScreen({ locale, xp, level, hints, dailyChallenge, dailyDone = false, onPlayDaily, onOpenSettings, onTabPress }: Props) {
  const s = useS();
  const [showToday, setShowToday] = useState(false);
  const [showLevels, setShowLevels] = useState(false);
  const t = kkCopy[locale];
  const { shownLevel, nextLevel, xpToNext, fraction } = levelProgress(xp, level);
  const xpLabel = xp === null ? '—' : formatNumber(xp, locale);

  const backdrop = (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Image source={img.bgHomeTop} resizeMode="cover" style={{ position: 'absolute', left: 0, top: s(-3), width: '100%', height: s(224) }} />
      <LinearGradient colors={[kk.bgTop, 'rgba(4,40,78,0)']} style={{ position: 'absolute', left: 0, right: 0, top: s(-6), height: s(34) }} />
      <LinearGradient colors={['rgba(0,46,96,0)', kk.bgMid]} style={{ position: 'absolute', left: 0, right: 0, top: s(190), height: s(36) }} />
    </View>
  );

  return (
    <KKScreen locale={locale} activeTab="home" onTabPress={onTabPress} backdrop={backdrop}>
      {/* HERO: logo, greeting (the character is part of the backdrop) */}
      <View style={{ height: s(218) }}>
        <Image source={img.logo} resizeMode="contain" style={{ position: 'absolute', left: s(14), top: s(2), width: s(162), height: s(94) }} />
        <Pressable onPress={onOpenSettings} accessibilityRole="button" accessibilityLabel={t.settings} style={[styles.gear, { right: s(15), top: s(5), width: s(38), height: s(38), borderRadius: s(19) }]}>
          <Image source={img.iconGear} resizeMode="contain" style={{ width: s(23), height: s(23) }} />
        </Pressable>
        <View style={{ position: 'absolute', left: s(22), top: s(108), width: s(232), transform: [{ rotate: '-5deg' }] }}>
          <KText numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} style={{ fontFamily: fonts.bold, fontSize: s(37), lineHeight: s(40), color: kk.white, textShadowColor: 'rgba(0,0,0,0.45)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 4 }}>{t.welcome1}</KText>
          <KText numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} style={{ fontFamily: fonts.heavy, fontSize: s(45), lineHeight: s(46), color: kk.yellow, marginLeft: s(5), textShadowColor: 'rgba(120,70,0,0.6)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 3 }}>{t.welcome2}</KText>
        </View>
        <LinearGradient colors={['rgba(255,210,31,0)', kk.yellow, kk.yellow, 'rgba(255,210,31,0)']} locations={[0, 0.2, 0.75, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ position: 'absolute', left: s(66), top: s(188), width: s(160), height: s(6), borderRadius: s(3), transform: [{ rotate: '-9deg' }] }} />
      </View>

      {/* XP / LEVEL */}
      <View style={{ marginHorizontal: s(15), marginTop: s(4) }}>
        <Pressable onPress={() => setShowLevels(true)} accessibilityRole="button">
        <LinearGradient colors={['#0B315C', '#07244B']} style={[styles.card, { height: s(78), borderRadius: s(20) }]}>
          <View style={{ paddingLeft: s(95), paddingRight: s(12), flex: 1, justifyContent: 'center' }}>
            <KText numberOfLines={1} style={{ fontFamily: fonts.heavy, fontSize: s(13), lineHeight: s(16), letterSpacing: 0.6, color: kk.yellow }}>{levelTitle(shownLevel, locale).toUpperCase()}</KText>
            <KText style={{ fontFamily: fonts.heavy, fontSize: s(27), lineHeight: s(30), color: kk.white }}>{xpLabel} XP</KText>
            <View style={{ marginTop: s(4), width: s(187), height: s(11), borderRadius: s(6), backgroundColor: kk.track, overflow: 'hidden' }}>
              <LinearGradient colors={[kk.yellowTop, kk.yellowBottom]} style={{ width: `${Math.round(fraction * 100)}%`, height: '100%', borderRadius: s(6) }} />
            </View>
          </View>
          <View style={{ position: 'absolute', right: s(14), top: 0, bottom: 0, justifyContent: 'center', alignItems: 'flex-end' }}>
            <KText style={{ fontFamily: fonts.heavy, fontSize: s(22), lineHeight: s(25), color: kk.yellow }}>{xp === null ? '—' : `${formatNumber(xpToNext, locale)} XP`}</KText>
            <KText style={{ fontFamily: fonts.semi, fontSize: s(15), lineHeight: s(19), color: '#9FB4D0' }}>{t.toLevel} {nextLevel}</KText>
          </View>
        </LinearGradient>
        </Pressable>
        <Pressable onPress={() => onTabPress('profile')} accessibilityRole="button" accessibilityLabel={t.tabProfile} style={{ position: 'absolute', left: s(6), top: s(-5), width: s(65), height: s(78), alignItems: 'center', justifyContent: 'center' }}>
          <Image source={img.shield} resizeMode="contain" style={{ width: s(65), height: s(78) }} />
          <KText style={{ position: 'absolute', fontFamily: fonts.heavy, fontSize: s(33), color: kk.white, includeFontPadding: false, transform: [{ translateY: -s(5) }, { translateX: -s(1) }] }}>{String(shownLevel).padStart(2, '0')}</KText>
        </Pressable>
      </View>

      {/* HINTS */}
      <View style={{ flexDirection: 'row', marginHorizontal: s(15), marginTop: s(8), gap: s(13) }}>
        <HintCard s={s} icon={img.iconScissors} title="50/50" count={hints.fiftyFifty} caption={t.hintsAvailable} />
        <HintCard s={s} icon={img.iconBulb} title={t.hintAnswer} count={hints.revealAnswer} caption={t.hintsAvailable} />
      </View>

      {/* DAILY CHALLENGE */}
      {dailyChallenge ? (
        <LinearGradient colors={['#46D739', '#0EA05B', '#1B7FC4']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ marginHorizontal: s(7), marginTop: s(10), borderRadius: s(20), padding: s(2.5) }}>
          <View style={{ minHeight: s(194), borderRadius: s(17.5), overflow: 'hidden' }}>
            <Art source={img.cardDailyHome} resizeMode="cover" />
            <LinearGradient colors={['rgba(3,22,52,0.92)', 'rgba(3,22,52,0.6)', 'rgba(3,22,52,0)']} locations={[0, 0.5, 0.72]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
            <DailyBadge label={t.dailyBadge} width={216} height={43} fontSize={22} radius={s(17)} />
            <View style={{ paddingLeft: s(17), paddingTop: s(52), paddingBottom: s(8), paddingRight: s(160) }}>
              <KText style={{ fontFamily: fonts.bold, fontSize: s(24), lineHeight: s(26), color: kk.white }}>{pickText(dailyChallenge.title, locale)}</KText>
              {dailyChallenge.subtitle ? <KText numberOfLines={1} style={{ fontFamily: fonts.semi, fontSize: s(14), lineHeight: s(17), color: kk.soft, marginTop: s(2) }}>{pickText(dailyChallenge.subtitleShort ?? dailyChallenge.subtitle, locale)}</KText> : null}
              {dailyChallenge.rewardXp ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: s(4) }}>
                  <Star size={s(22)} />
                  <KText style={{ fontFamily: fonts.heavy, fontSize: s(26), color: kk.yellow, marginLeft: s(5) }}>+{dailyChallenge.rewardXp} XP</KText>
                </View>
              ) : null}
              {dailyDone ? <DoneButton label={t.dailyDone} width={218} height={48} fontSize={26} style={{ marginTop: s(6) }} /> : <PlayButton label={t.playNow} width={218} height={48} onPress={() => onPlayDaily(dailyChallenge.mode)} style={{ marginTop: s(6) }} />}
            </View>
          </View>
        </LinearGradient>
      ) : null}

      {/* TODAY IN FOOTBALL */}
      <Pressable onPress={() => setShowToday(true)} accessibilityRole="button" accessibilityLabel={t.todayLabel} style={{ flexDirection: 'row', marginHorizontal: s(7), marginTop: s(10), height: s(74) }}>
        <Image source={img.thumbToday} resizeMode="cover" style={{ width: s(100), height: s(74), borderRadius: s(16), borderWidth: 1.5, borderColor: 'rgba(60,150,230,0.7)' }} />
        <LinearGradient colors={['#0B315C', '#07244B']} style={[styles.card, { flex: 1, marginLeft: s(8), borderRadius: s(20), paddingLeft: s(12), paddingRight: s(14), flexDirection: 'row', alignItems: 'center' }]}>
          <View style={{ flex: 1 }}>
            <KText style={{ fontFamily: fonts.heavy, fontSize: s(16.5), lineHeight: s(19), color: kk.yellow, letterSpacing: 0.2 }}>{t.todayLabel}</KText>
            <KText numberOfLines={2} style={{ maxWidth: s(170), fontFamily: fonts.semi, fontSize: s(21), lineHeight: s(24), color: kk.white, marginTop: s(2) }}>{t.todayTitle}</KText>
          </View>
          <Chevron size={s(14)} thickness={s(3.4)} />
        </LinearGradient>
      </Pressable>
      <LevelsModal visible={showLevels} locale={locale} level={shownLevel} onClose={() => setShowLevels(false)} />
      <TodayModal visible={showToday} locale={locale} onClose={() => setShowToday(false)} />
    </KKScreen>
  );
}

function HintCard({ s, icon, title, count, caption }: { s: (n: number) => number; icon: number; title: string; count: number; caption: string }) {
  return (
    <LinearGradient colors={['#0B315C', '#07244B']} style={[styles.card, { flex: 1, height: s(70), borderRadius: s(20), flexDirection: 'row', alignItems: 'center', paddingLeft: s(14) }]}>
      <Image source={icon} resizeMode="contain" style={{ width: s(42), height: s(42) }} />
      <View style={{ marginLeft: s(14), flex: 1 }}>
        <KText numberOfLines={1} style={{ fontFamily: fonts.condHeavy, fontSize: s(23), lineHeight: s(25), color: kk.white, letterSpacing: 0.3 }}>{title}</KText>
        <KText style={{ fontFamily: fonts.bold, fontSize: s(21), lineHeight: s(24), color: kk.white }}>× {count}</KText>
        <KText numberOfLines={1} style={{ fontFamily: fonts.semi, fontSize: s(14), lineHeight: s(16), color: '#D5E4F7' }}>{caption}</KText>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gear: { position: 'absolute', backgroundColor: 'rgba(5,22,48,0.55)', alignItems: 'center', justifyContent: 'center' },
  card: { borderWidth: 1, borderColor: kk.cardBorder, shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 8, shadowOffset: { width: 0, height: 4 }, elevation: 4 },
});
