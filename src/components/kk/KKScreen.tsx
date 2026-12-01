import React from 'react';
import { Platform, ScrollView, StatusBar, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { kk, useS } from '../../theme/kk';
import TabBar, { type TabKey } from './TabBar';
import type { SupportedLocale } from '../../i18n/locales';

type Props = {
  locale: SupportedLocale;
  activeTab: TabKey;
  onTabPress: (tab: TabKey) => void;
  /** Optional artwork behind the content. Positioned from the top of the safe area (design y = 44 pt). */
  backdrop?: React.ReactNode;
  children: React.ReactNode;
};

/** Common frame of Home / Sfide / Gioca: gradient background, scrollable content and bottom tab bar. */
export default function KKScreen({ locale, activeTab, onTabPress, backdrop, children }: Props) {
  const s = useS();
  const insets = useSafeAreaInsets();
  // On web (preview only) there are no insets: emulate a phone status bar.
  const top = Platform.OS === 'web' ? 44 : insets.top;
  // Some Android devices report 0 even with 3-button navigation: keep a minimum gap plus a small lift.
  const bottom = Platform.OS === 'android' ? Math.max(insets.bottom, 20) + 10 : insets.bottom;
  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" />
      <LinearGradient colors={[kk.bgTop, kk.bgMid, kk.bgLow, kk.bgBottom]} locations={[0, 0.3, 0.55, 1]} style={StyleSheet.absoluteFill} />
      <View style={[styles.safe, { paddingTop: top }]}>
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top, bottom: 0 }}>{backdrop}</View>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: s(70) + bottom }}
        >
          {children}
        </ScrollView>
        <TabBar locale={locale} active={activeTab} onPress={onTabPress} bottomInset={bottom} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: kk.bgBottom },
  safe: { flex: 1 },
});
