import React from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { kk, fonts, useS } from '../theme/kk';
import type { SupportedLocale } from '../i18n/locales';
import { kkCopy } from '../i18n/kkCopy';
import { pickText, type DailyChallenge, type Mission, type MissionIcon, type QuizMode } from '../data/challenges';
import KKScreen from '../components/kk/KKScreen';
import { img } from '../components/kk/images';
import { Art, DailyBadge, DoneButton, KText, PlayButton, ScreenHeaderBack, Star } from '../components/kk/parts';
import type { TabKey } from '../components/kk/TabBar';

type Props = {
  locale: SupportedLocale;
  dailyChallenge: DailyChallenge | null;
  /** Any number of missions (0 hides the section). */
  missions: Mission[];
  /** Show the "weekend tournament" banner. */
  showTournament?: boolean;
  dailyDone?: boolean;
  onPlayDaily: (mode: QuizMode) => void;
  onOpenTournament: () => void;
  onOpenDuels: () => void;
  /** Number of duels waiting for your answer. */
  duelBadge?: number;
  /** Called when a weekly mission is tapped. */
  onOpenMission: (mission: Mission) => void;
  onBack: () => void;
  onOpenLeaderboard: () => void;
  onTabPress: (tab: TabKey) => void;
};

const DUEL_BANNER = {
  it: { title: 'DUELLI', text: 'Sfida un altro giocatore sulle stesse domande', cta: 'SFIDA' },
  en: { title: 'DUELS', text: 'Challenge another player on the same questions', cta: 'CHALLENGE' },
  es: { title: 'DUELOS', text: 'Reta a otro jugador con las mismas preguntas', cta: 'RETAR' },
  fr: { title: 'DUELS', text: 'Défie un autre joueur sur les mêmes questions', cta: 'DÉFIER' },
  de: { title: 'DUELLE', text: 'Fordere einen Spieler mit denselben Fragen heraus', cta: 'HERAUSFORDERN' },
} as const;

const missionIcons: Record<MissionIcon, number> = { trophy: img.missionTrophy, scout: img.missionScout, fire: img.missionFire };

export default function ChallengesScreen({ locale, dailyChallenge, missions, showTournament = true, dailyDone = false, duelBadge = 0, onPlayDaily, onOpenTournament, onOpenDuels, onOpenMission, onBack, onOpenLeaderboard, onTabPress }: Props) {
  const s = useS();
  const t = kkCopy[locale];

  return (
    <KKScreen locale={locale} activeTab="challenges" onTabPress={onTabPress}>
      {/* header */}
      <View style={{ height: s(50), marginTop: s(2), flexDirection: 'row', alignItems: 'center', paddingHorizontal: s(10) }}>
        <ScreenHeaderBack onPress={onBack} label={t.back} />
        <KText numberOfLines={1} style={{ flex: 1, textAlign: 'center', fontFamily: fonts.condHeavyItalic, fontSize: s(33), color: kk.white, textShadowColor: 'rgba(0,0,0,0.4)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 3 }}>{t.challengesTitle}</KText>
        <Pressable onPress={onOpenLeaderboard} accessibilityRole="button" accessibilityLabel={t.leaderboard} hitSlop={10} style={{ width: s(40), height: s(40), alignItems: 'center', justifyContent: 'center' }}>
          <Image source={img.iconTrophyHeader} resizeMode="contain" style={{ width: s(34), height: s(36) }} />
        </Pressable>
      </View>

      {/* daily challenge */}
      {dailyChallenge ? (
        <View style={{ marginHorizontal: s(6), marginTop: s(8), borderRadius: s(24), borderWidth: 1.5, borderColor: 'rgba(120,170,240,0.55)', overflow: 'hidden' }}>
          <View style={{ minHeight: s(257) }}>
            <Art source={img.cardDailySfide} resizeMode="cover" />
            <LinearGradient colors={['rgba(3,22,52,0.92)', 'rgba(3,22,52,0.55)', 'rgba(3,22,52,0)']} locations={[0, 0.5, 0.74]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
            <DailyBadge label={t.dailyBadge} width={204} height={45} fontSize={23} radius={s(22)} />
            <View style={{ paddingLeft: s(15), paddingTop: s(58), paddingBottom: s(14), paddingRight: s(170) }}>
              <KText style={{ fontFamily: fonts.bold, fontSize: s(27), lineHeight: s(30), color: kk.white }}>{pickText(dailyChallenge.title, locale)}</KText>
              {dailyChallenge.subtitle ? <KText style={{ fontFamily: fonts.semi, fontSize: s(15), lineHeight: s(19), color: kk.soft, marginTop: s(3) }}>{pickText(dailyChallenge.subtitle, locale)}</KText> : null}
              {dailyChallenge.progress ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: s(8) }}>
                  <Image source={img.iconClock} resizeMode="contain" style={{ width: s(26), height: s(26) }} />
                  <KText style={{ fontFamily: fonts.semi, fontSize: s(24), color: '#D7DEE9', marginLeft: s(9) }}>{dailyChallenge.progress.current} / {dailyChallenge.progress.total}</KText>
                </View>
              ) : null}
              {dailyChallenge.rewardXp ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: s(5) }}>
                  <Star size={s(28)} />
                  <KText style={{ fontFamily: fonts.heavy, fontSize: s(26), color: kk.yellow, marginLeft: s(4) }}>+{dailyChallenge.rewardXp} XP</KText>
                </View>
              ) : null}
              {dailyDone ? <DoneButton label={t.dailyDone} width={182} height={50} fontSize={24} style={{ marginTop: s(11) }} /> : <PlayButton label={t.playNow} width={182} height={50} fontSize={26} onPress={() => onPlayDaily(dailyChallenge.mode)} style={{ marginTop: s(11) }} />}
            </View>
          </View>
        </View>
      ) : null}

      {/* weekly missions */}
      {missions.length > 0 ? (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: s(17), marginLeft: s(13), marginBottom: s(8) }}>
            <Star size={s(27)} />
            <KText style={{ fontFamily: fonts.condHeavyItalic, fontSize: s(25), color: kk.white, marginLeft: s(10) }}>{t.weeklyMissions}</KText>
          </View>
          <View style={{ marginHorizontal: s(9), gap: s(9) }}>
            {missions.map((mission) => <MissionRow key={mission.id} mission={mission} locale={locale} s={s} onPress={() => onOpenMission(mission)} />)}
          </View>
        </>
      ) : null}

      {/* duels banner */}
      <Pressable onPress={onOpenDuels} accessibilityRole="button" accessibilityLabel={DUEL_BANNER[locale].title} style={({ pressed }) => ({ opacity: pressed ? 0.88 : 1 })}>
        <LinearGradient colors={['#14376B', '#2A1A5E']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ marginHorizontal: s(6), marginTop: s(15), minHeight: s(84), borderRadius: s(20), borderWidth: 1.5, borderColor: 'rgba(255,210,31,0.6)', flexDirection: 'row', alignItems: 'center', paddingHorizontal: s(14) }}>
          <KText style={{ fontSize: s(38) }}>⚔️</KText>
          <View style={{ flex: 1, marginLeft: s(12) }}>
            <KText numberOfLines={1} style={{ fontFamily: fonts.condHeavyItalic, fontSize: s(28), color: kk.white }}>{DUEL_BANNER[locale].title}</KText>
            <KText numberOfLines={2} style={{ fontFamily: fonts.semi, fontSize: s(14.5), lineHeight: s(18), color: '#D3E0F2' }}>{DUEL_BANNER[locale].text}</KText>
          </View>
          <LinearGradient colors={[kk.yellowTop, kk.yellowBottom]} style={{ height: s(30), paddingHorizontal: s(16), borderRadius: s(15), alignItems: 'center', justifyContent: 'center' }}>
            <KText style={{ fontFamily: fonts.condHeavyItalic, fontSize: s(18), color: kk.navyText }}>{DUEL_BANNER[locale].cta}</KText>
          </LinearGradient>
          {duelBadge > 0 ? (
            <View style={{ position: 'absolute', top: s(-6), right: s(-2), minWidth: s(26), height: s(26), borderRadius: s(13), paddingHorizontal: s(6), backgroundColor: '#FF4D4D', borderWidth: 2, borderColor: '#0B1830', alignItems: 'center', justifyContent: 'center' }}>
              <KText style={{ fontFamily: fonts.heavy, fontSize: s(15), color: kk.white }}>{duelBadge}</KText>
            </View>
          ) : null}
        </LinearGradient>
      </Pressable>

      {/* tournament banner */}
      {showTournament ? (
        <Pressable onPress={onOpenTournament} accessibilityRole="button" accessibilityLabel={t.tournament} style={({ pressed }) => ({ opacity: pressed ? 0.88 : 1 })}>
        <View style={{ marginHorizontal: s(6), marginTop: s(15), height: s(90), borderRadius: s(20), borderWidth: 1.5, borderColor: 'rgba(190,110,255,0.75)', overflow: 'hidden' }}>
          <View style={{ flex: 1 }}>
            <Art source={img.bannerTournament} resizeMode="stretch" />
            <View style={{ position: 'absolute', left: s(134), right: s(10), top: s(10), alignItems: 'center' }}>
              <KText numberOfLines={1} style={{ fontFamily: fonts.condHeavyItalic, fontSize: s(28), color: kk.white, textShadowColor: 'rgba(0,0,0,0.5)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 3 }}>{t.tournament}</KText>
              <LinearGradient colors={[kk.yellowTop, kk.yellowBottom]} style={{ marginTop: s(6), height: s(28), paddingHorizontal: s(22), borderRadius: s(14), alignItems: 'center', justifyContent: 'center' }}>
                <KText style={{ fontFamily: fonts.condHeavyItalic, fontSize: s(19), color: kk.navyText }}>{t.tournamentCta}</KText>
              </LinearGradient>
            </View>
          </View>
        </View>
        </Pressable>
      ) : null}
    </KKScreen>
  );
}

function MissionRow({ mission, locale, s, onPress }: { mission: Mission; locale: SupportedLocale; s: (n: number) => number; onPress: () => void }) {
  const fraction = mission.target > 0 ? Math.max(0, Math.min(1, mission.current / mission.target)) : 0;
  const barColors: [string, string] = mission.accent === 'green' ? ['#9BF04A', '#4FD11C'] : [kk.yellowTop, kk.yellowBottom];
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={pickText(mission.title, locale)} style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}>
    <LinearGradient colors={['#0C3157', '#0A2748']} style={{ height: s(77), borderRadius: s(20), borderWidth: 1, borderColor: 'rgba(96,150,215,0.30)', flexDirection: 'row', overflow: 'hidden' }}>
      <View style={{ width: s(93), justifyContent: 'center', paddingLeft: s(13) }}>
        <Image source={missionIcons[mission.icon] ?? img.missionTrophy} resizeMode="cover" style={{ width: s(63), height: s(63), borderRadius: s(16) }} />
      </View>
      <View style={{ flex: 1, justifyContent: 'center', paddingRight: s(6) }}>
        <KText numberOfLines={1} style={{ fontFamily: fonts.bold, fontSize: s(20), lineHeight: s(22), color: kk.white }}>{pickText(mission.title, locale)}</KText>
        <KText numberOfLines={1} style={{ fontFamily: fonts.semi, fontSize: s(15.5), lineHeight: s(18), color: '#D3E0F2' }}>{pickText(mission.description, locale)}</KText>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: s(4) }}>
          <View style={{ width: s(136), height: s(10), borderRadius: s(5), backgroundColor: kk.track, overflow: 'hidden' }}>
            <LinearGradient colors={barColors} style={{ width: `${Math.round(fraction * 100)}%`, height: '100%', borderRadius: s(5) }} />
          </View>
          <KText style={{ fontFamily: fonts.bold, fontSize: s(19), color: kk.white, marginLeft: s(11) }}>{mission.current} / {mission.target}</KText>
        </View>
      </View>
      <View style={{ width: s(91), alignItems: 'center', justifyContent: 'center', flexDirection: 'row', backgroundColor: 'rgba(4,22,48,0.38)', borderLeftWidth: 1, borderLeftColor: 'rgba(120,170,230,0.18)' }}>
        <Star size={s(18)} />
        <KText style={{ fontFamily: fonts.heavy, fontSize: s(15.5), color: kk.yellow, marginLeft: s(3) }}>+{mission.rewardXp} XP</KText>
      </View>
    </LinearGradient>
    </Pressable>
  );
}
