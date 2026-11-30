import React from 'react';
import { Platform, SafeAreaView, ScrollView, StatusBar, StyleSheet, View } from 'react-native';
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
  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" />
      <LinearGradient colors={[kk.bgTop, kk.bgMid, kk.bgLow, kk.bgBottom]} locations={[0, 0.3, 0.55, 1]} style={StyleSheet.absoluteFill} />
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: s(60), backgroundColor: kk.tabBar }} />
      <SafeAreaView style={[styles.safe, { marginTop: Platform.OS === 'web' ? 44 : 0 }]}>
        {backdrop}
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight ?? 0) : 0, paddingBottom: s(86) }}
        >
          {children}
        </ScrollView>
        <TabBar locale={locale} active={activeTab} onPress={onTabPress} />
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: kk.bgBottom },
  safe: { flex: 1 },
});
