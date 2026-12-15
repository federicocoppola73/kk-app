import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Pressable, View } from 'react-native';
import { kk, fonts, useS } from '../theme/kk';
import KKScreen from '../components/kk/KKScreen';
import BadgeModal from '../components/kk/BadgeModal';
import { KCard } from '../components/kk/quiz';
import { KText, ScreenHeaderBack } from '../components/kk/parts';
import type { TabKey } from '../components/kk/TabBar';
import type { SupportedLocale } from '../i18n/locales';
import { badgesCopy } from '../i18n/badgesCopy';
import { BADGES, BADGE_LOCKED_IMAGE, type BadgeId } from '../data/badges';
import { shareBadge, subscribeBadges, type UnlockedBadges } from '../services/badges';

type Props = { locale: SupportedLocale; uid: string; onBack: () => void; onTabPress: (tab: TabKey) => void };

export default function BadgesScreen({ locale, uid, onBack, onTabPress }: Props) {
  const s = useS();
  const t = badgesCopy(locale);
  const [unlocked, setUnlocked] = useState<UnlockedBadges | null>(null);
  const [failed, setFailed] = useState(false);
  const [selected, setSelected] = useState<BadgeId | null>(null);

  useEffect(() => subscribeBadges(uid, (value) => { setUnlocked(value); setFailed(false); }, (error) => {
    console.warn('Unable to load badges:', error);
    setFailed(true);
  }), [uid]);

  const count = unlocked ? BADGES.filter((badge) => unlocked[badge.id] !== undefined).length : 0;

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
          <KText style={{ marginHorizontal: s(18), marginTop: s(10), fontFamily: fonts.condHeavy, fontSize: s(24), color: kk.yellow }}>{count}/{BADGES.length}</KText>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: s(11), marginTop: s(6) }}>
            {BADGES.map((badge) => {
              const isUnlocked = unlocked[badge.id] !== undefined;
              const text = t.badges[badge.id];
              return (
                <View key={badge.id} style={{ width: '50%', padding: s(4) }}>
                  <Pressable disabled={!isUnlocked} onPress={() => setSelected(badge.id)} accessibilityRole="button" accessibilityLabel={isUnlocked ? `${text.name}, ${t.tiers[badge.tier]}` : `${t.locked}: ${text.description}`}>
                    <KCard style={{ padding: s(12), alignItems: 'center', minHeight: s(210) }}>
                      <Image source={isUnlocked ? badge.image : BADGE_LOCKED_IMAGE} resizeMode="contain" style={{ width: s(96), height: s(96) }} />
                      <KText style={{ marginTop: s(6), textAlign: 'center', fontFamily: fonts.condHeavyItalic, fontSize: s(22), lineHeight: s(24), color: isUnlocked ? kk.white : '#7F9CC4', textTransform: 'uppercase' }}>{isUnlocked ? text.name : '???'}</KText>
                      <KText style={{ marginTop: s(4), textAlign: 'center', fontFamily: fonts.semi, fontSize: s(13), lineHeight: s(17), color: '#B8CDE8' }}>{text.description}</KText>
                      <KText style={{ marginTop: 'auto', paddingTop: s(6), fontFamily: fonts.heavy, fontSize: s(12), letterSpacing: 1, color: isUnlocked ? kk.yellow : '#7F9CC4', textTransform: 'uppercase' }}>{isUnlocked ? t.tiers[badge.tier] : t.locked}</KText>
                    </KCard>
                  </Pressable>
                </View>
              );
            })}
          </View>
        </>
      ) : null}

      {selected ? <BadgeModal badgeId={selected} locale={locale} isNew={false} onShare={() => { void shareBadge(selected, locale); }} onClose={() => setSelected(null)} /> : null}
    </KKScreen>
  );
}
