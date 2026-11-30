import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { kk, fonts, useS } from '../../theme/kk';
import { img } from './images';
import { kkCopy } from '../../i18n/kkCopy';
import type { SupportedLocale } from '../../i18n/locales';

export type TabKey = 'home' | 'challenges' | 'play' | 'profile';

const icons = {
  home: { on: img.tabHomeOn, off: img.tabHomeOff },
  challenges: { on: img.tabTrophyOn, off: img.tabTrophyOff },
  play: { on: img.tabBallOn, off: img.tabBallOff },
  profile: { on: img.tabPersonOn, off: img.tabPersonOff },
};

export default function TabBar({ locale, active, onPress, bottomInset = 0 }: { locale: SupportedLocale; active: TabKey; onPress: (tab: TabKey) => void; bottomInset?: number }) {
  const s = useS();
  const t = kkCopy[locale];
  const labels: Record<TabKey, string> = { home: t.tabHome, challenges: t.tabChallenges, play: t.tabPlay, profile: t.tabProfile };
  const order: TabKey[] = ['home', 'challenges', 'play', 'profile'];
  return (
    <View style={[styles.bar, { height: s(72) + bottomInset, paddingTop: s(7) }]}>
      {order.map((key) => {
        const on = key === active;
        return (
          <Pressable key={key} onPress={() => onPress(key)} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={labels[key]} style={styles.item}>
            <Image source={on ? icons[key].on : icons[key].off} resizeMode="contain" style={{ width: s(46), height: s(36) }} />
            <Text allowFontScaling={false} numberOfLines={1} style={{ fontFamily: fonts.bold, fontSize: s(16), marginTop: s(2), color: on ? kk.yellow : kk.muted }}>{labels[key]}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', backgroundColor: kk.tabBar, borderTopWidth: 1, borderTopColor: kk.tabBorder, borderTopLeftRadius: 14, borderTopRightRadius: 14 },
  item: { flex: 1, alignItems: 'center' },
});
