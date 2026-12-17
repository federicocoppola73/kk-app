import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Pressable, View } from 'react-native';
import { kk, fonts, useS } from '../theme/kk';
import KKScreen from '../components/kk/KKScreen';
import BadgeModal from '../components/kk/BadgeModal';
import { KCard } from '../components/kk/quiz';
import { KText, ScreenHeaderBack } from '../components/kk/parts';
import type { TabKey } from '../components/kk/TabBar';
import type { SupportedLocale } from '../i18n/locales';
import { badgeDescription, badgeTierLabel, badgesCopy } from '../i18n/badgesCopy';
import { BADGES, BADGE_LOCKED_IMAGE, TIER_COLORS, TOTAL_BADGE_LEVELS, badgeImage, badgeLevelsDone, badgeTier, type BadgeId } from '../data/badges';
import { subscribeBadges, type UnlockedBadges } from '../services/badges';

type Props = { locale: SupportedLocale; uid: string; nickname: string; onBack: () => void; onTabPress: (tab: TabKey) => void };

export default function BadgesScreen({ locale, uid, nickname, onBack, onTabPress }: Props) {
  const s = useS();
  const t = badgesCopy(locale);
  const [unlocked, setUnlocked] = useState<UnlockedBadges | null>(null);
  const [failed, setFailed] = useState(false);
  const [selected, setSelected] = useState<BadgeId | null>(null);

  useEffect(() => subscribeBadges(uid, (value) => { setUnlocked(value); setFailed(false); }, (error) => {
    console.warn('Unable to load badges:', error);
    setFailed(true);
  }), [uid]);

  const count = unlocked ? badgeLevelsDone(unlocked) : 0;

  return (
    <KKScreen locale={locale} activeTab="profile" onTabPress={onTabPress}>
      <View style={{ height: s(50), flexDirection: 'row', alignItems: 'center', paddingHorizontal: s(10), marginTop: s(2) }}>
        <ScreenHeaderBack onPress={onBack} label={t.back} />
        <KText style={{ flex: 1, textAlign: 'center', fontFamily: fonts.condHeavyItalic, fontSize: s(29), color: kk.white }}>{t.title}</KText>
        <View style={{ width: s(40) }} />
      </View>

      <KText style={{ marginHorizontal: s(18), marginTop: s(6), fontFamily: fonts.semi, fontSize: s(14), lineHeight: s(19), color: '#B8CDE8' }}>{t.subtitle}</KText>

      {failed ? <KText style={{ margin: s(20), textAlign: 'center', fontFamily: fonts.bold, color: '#FF6A5F' }}>{t.error}</KText> : null}
      {!unlocked && !failed ? <ActivityIndicator style={{ marginTop: s(30) }} color={kk.yellow} /> : null}

      {unlocked ? (
        <>
          <KText style={{ marginHorizontal: s(18), marginTop: s(10), fontFamily: fonts.condHeavy, fontSize: s(24), color: kk.yellow }}>{count}/{TOTAL_BADGE_LEVELS}</KText>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: s(11), marginTop: s(6) }}>
            {BADGES.map((badge) => {
              const level = unlocked[badge.id];
              const isUnlocked = level !== undefined;
              const shownLevel = level ?? 1;
              const text = t.badges[badge.id];
              const tier = isUnlocked ? badgeTier(badge, shownLevel) : null;
              const tierLabel = badgeTierLabel(locale, badge.id, shownLevel);
              return (
                <View key={badge.id} style={{ width: '50%', padding: s(4) }}>
                  <Pressable disabled={!isUnlocked} onPress={() => setSelected(badge.id)} accessibilityRole="button" accessibilityLabel={isUnlocked ? (tierLabel ? `${text.name}, ${tierLabel}` : text.name) : `${t.locked}: ${badgeDescription(locale, badge.id, 1)}`}>
                    <KCard style={{ padding: s(12), alignItems: 'center', minHeight: s(210) }}>
                      <Image source={isUnlocked ? badgeImage(badge, shownLevel) : BADGE_LOCKED_IMAGE} resizeMode="contain" style={{ width: s(96), height: s(96) }} />
                      <KText style={{ marginTop: s(6), textAlign: 'center', fontFamily: fonts.condHeavyItalic, fontSize: s(22), lineHeight: s(24), color: isUnlocked ? kk.white : '#7F9CC4', textTransform: 'uppercase' }}>{isUnlocked ? text.name : '???'}</KText>
                      <KText style={{ marginTop: s(4), textAlign: 'center', fontFamily: fonts.semi, fontSize: s(13), lineHeight: s(17), color: '#B8CDE8' }}>{badgeDescription(locale, badge.id, shownLevel)}</KText>
                      {/* Scritta in basso: livello (solo badge a livelli) oppure "da sbloccare"; i badge singoli sbloccati non hanno scritta. */}
                      <KText style={{ marginTop: 'auto', paddingTop: s(6), minHeight: s(24), fontFamily: fonts.heavy, fontSize: s(12), letterSpacing: 1, color: tier ? TIER_COLORS[tier] : '#7F9CC4', textTransform: 'uppercase' }}>{isUnlocked ? (tierLabel ?? '') : t.locked}</KText>
                    </KCard>
                  </Pressable>
                </View>
              );
            })}
          </View>
        </>
      ) : null}

      {selected ? <BadgeModal badgeId={selected} level={unlocked?.[selected] ?? 1} locale={locale} nickname={nickname} isNew={false} onClose={() => setSelected(null)} /> : null}
    </KKScreen>
  );
}
