import React, { useState } from 'react';
import type { User } from 'firebase/auth';
import { Pressable, SafeAreaView, ScrollView, StatusBar, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { colors } from '../theme/colors';
import type { SupportedLocale } from '../i18n/locales';
import { translations } from '../i18n/translations';
import ReportProblemModal from '../components/ReportProblemModal';
import appConfig from '../../app.json';
import { soundCopy } from '../i18n/soundCopy';
import { setEffectsEnabled, setMusicEnabled, useSoundSettings } from '../services/sound';

type Props = {
  locale: SupportedLocale;
  nickname: string;
  authUser: User;
  selectedLocale: SupportedLocale | null;
  onChangeLocale: (locale: SupportedLocale | null) => void;
  onBack: () => void;
};

const languages: { code: SupportedLocale | null; label: string; nativeLabel: string }[] = [
  { code: null, label: 'Automatic', nativeLabel: 'Automatica' },
  { code: 'it', label: 'Italiano', nativeLabel: 'Italiano' },
  { code: 'en', label: 'English', nativeLabel: 'English' },
  { code: 'es', label: 'Español', nativeLabel: 'Español' },
  { code: 'fr', label: 'Français', nativeLabel: 'Français' },
  { code: 'de', label: 'Deutsch', nativeLabel: 'Deutsch' },
];

export default function SettingsScreen({ locale, nickname, authUser, selectedLocale, onChangeLocale, onBack }: Props) {
  const t = translations[locale];
  const [reportVisible, setReportVisible] = useState(false);
  const sound = useSoundSettings();
  const sc = soundCopy[locale];

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" />
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Pressable onPress={onBack} style={styles.back}><Text style={styles.backText}>‹  {t.settingsBack}</Text></Pressable>
        <Text style={styles.eyebrow}>KIT & KICK</Text>
        <Text style={styles.title}>{t.settingsTitle}</Text>

        <Text style={styles.section}>{t.languageSection}</Text>
        <Text style={styles.description}>{t.languageDescription}</Text>
        <View style={styles.options}>
          {languages.map((language) => {
            const selected = selectedLocale === language.code;
            return (
              <Pressable key={language.code ?? 'auto'} onPress={() => onChangeLocale(language.code)} style={[styles.option, selected && styles.optionSelected]}>
                <Text style={[styles.optionLabel, selected && styles.optionLabelSelected]}>{language.code === null ? ({it:'Automatica',en:'Automatic',es:'Automático',fr:'Automatique',de:'Automatisch'} as const)[locale] : language.nativeLabel}</Text>
                <Text style={styles.radio}>{selected ? '●' : '○'}</Text>
              </Pressable>
            );
          })}
        </View>
        <View style={styles.comingSoon}>
          <Text style={styles.section}>{t.reportSection}</Text>
          <Text style={styles.description}>{t.reportSectionDescription}</Text>
          <Pressable onPress={() => setReportVisible(true)} style={styles.reportButton}><Text style={styles.reportButtonText}>{t.reportOpen}</Text></Pressable>
        </View>
        <View style={styles.comingSoon}>
          <Text style={styles.section}>{sc.section}</Text>
          <Text style={styles.description}>{sc.description}</Text>
          <View style={styles.soundRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.optionLabel}>{sc.effects}</Text>
              <Text style={styles.soundHint}>{sc.effectsHint}</Text>
            </View>
            <Switch value={sound.effects} onValueChange={(v) => { void setEffectsEnabled(v); }} trackColor={{ false: '#29415D', true: colors.electricBlue }} thumbColor={colors.white} />
          </View>
          <View style={styles.soundRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.optionLabel}>{sc.music}</Text>
              <Text style={styles.soundHint}>{sc.musicHint}</Text>
            </View>
            <Switch value={sound.music} onValueChange={(v) => { void setMusicEnabled(v); }} trackColor={{ false: '#29415D', true: colors.electricBlue }} thumbColor={colors.white} />
          </View>
        </View>
        <View style={styles.comingSoon}>
          <Text style={styles.section}>{t.dataSourceSection}</Text>
          <Text style={styles.description}>{t.dataSourceText}</Text>
        </View>
        <Text style={styles.footer}>{t.slogan}</Text>
      </ScrollView>
      <ReportProblemModal visible={reportVisible} locale={locale} nickname={nickname} appVersion={appConfig.expo.version} onClose={() => setReportVisible(false)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.midnightNavy },
  container: { flexGrow: 1, padding: 22, paddingTop: (StatusBar.currentHeight ?? 0) + 12, paddingBottom: 56 },
  back: { alignSelf: 'flex-start', paddingVertical: 8, marginBottom: 24 },
  backText: { color: colors.iceBlue, fontSize: 14, fontWeight: '800' },
  eyebrow: { color: colors.iceBlue, fontSize: 10, fontWeight: '900', letterSpacing: 2 },
  title: { color: colors.white, fontSize: 30, fontWeight: '900', marginTop: 6, marginBottom: 28 },
  section: { color: colors.gold, fontSize: 13, fontWeight: '900', letterSpacing: 1 },
  description: { color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 7, marginBottom: 14 },
  options: { gap: 8 },
  option: { minHeight: 48, borderRadius: 12, borderWidth: 1, borderColor: '#29415D', backgroundColor: colors.surface, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  optionSelected: { borderColor: colors.electricBlue, backgroundColor: '#142F4D' },
  optionLabel: { color: colors.white, fontSize: 13, fontWeight: '700' },
  optionLabelSelected: { color: colors.iceBlue },
  radio: { color: colors.iceBlue, fontSize: 18 },
  soundRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
  soundHint: { color: colors.muted, fontSize: 11, lineHeight: 15, marginTop: 2 },
  comingSoon: { marginTop: 30, padding: 16, borderRadius: 14, backgroundColor: '#102746', borderWidth: 1, borderColor: '#294968' },
  reportButton: { minHeight: 44, borderRadius: 11, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  reportButtonText: { color: colors.midnightNavy, fontSize: 12, fontWeight: '900' },
  footer: { color: colors.iceBlue, fontSize: 9, fontWeight: '900', letterSpacing: 1.2, textAlign: 'center', marginTop: 30, paddingTop: 20 },
});
