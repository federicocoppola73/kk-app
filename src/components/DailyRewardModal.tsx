import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Linking, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { SupportedLocale } from '../i18n/locales';
import type { DailyRewardResult } from '../services/dailyRewards';

const copy = {
  it: { title: 'PREMIO GIORNALIERO', subtitle: 'La tua costanza viene premiata', fact: 'IL FATTO CALCISTICO DI OGGI', progress: 'IL TUO PERCORSO', hint50: 'Aiuto 50/50', hintAnswer: 'Risposta corretta', xp: 'XP', day: 'GIORNO', source: 'FONTE STORICA', close: 'CONTINUA', tomorrow: 'Torna domani per un altro premio e un altro fatto.' },
  en: { title: 'DAILY REWARD', subtitle: 'Consistency pays off', fact: 'FOOTBALL HISTORY TODAY', progress: 'YOUR 7-DAY JOURNEY', hint50: '50/50 hint', hintAnswer: 'Reveal answer', xp: 'XP', day: 'DAY', source: 'HISTORICAL SOURCE', close: 'CONTINUE', tomorrow: 'Come back tomorrow for another reward and another fact.' },
  es: { title: 'RECOMPENSA DIARIA', subtitle: 'La constancia tiene premio', fact: 'HISTORIA DEL FÚTBOL', progress: 'TU RECORRIDO DE 7 DÍAS', hint50: 'Ayuda 50/50', hintAnswer: 'Respuesta correcta', xp: 'XP', day: 'DÍA', source: 'FUENTE HISTÓRICA', close: 'CONTINUAR', tomorrow: 'Vuelve mañana para otro premio y otro dato.' },
  fr: { title: 'RÉCOMPENSE QUOTIDIENNE', subtitle: 'La régularité est récompensée', fact: 'HISTOIRE DU FOOTBALL', progress: 'VOTRE PARCOURS DE 7 JOURS', hint50: 'Indice 50/50', hintAnswer: 'Révéler la réponse', xp: 'XP', day: 'JOUR', source: 'SOURCE HISTORIQUE', close: 'CONTINUER', tomorrow: 'Revenez demain pour une nouvelle récompense et un nouveau fait.' },
  de: { title: 'TÄGLICHE BELOHNUNG', subtitle: 'Beständigkeit zahlt sich aus', fact: 'FUSSBALLGESCHICHTE', progress: 'DEIN 7-TAGE-PFAD', hint50: '50/50-Hilfe', hintAnswer: 'Antwort aufdecken', xp: 'XP', day: 'TAG', source: 'HISTORISCHE QUELLE', close: 'WEITER', tomorrow: 'Komm morgen für eine neue Belohnung und einen neuen Fakt zurück.' },
} as const;

const dayRewards = {
  it: ['1 XP', '2 XP', '3 XP', '1 aiuto 50/50', '6 XP', '1 risposta corretta', '10 XP + 1 aiuto casuale'],
  en: ['1 XP', '2 XP', '3 XP', '1 50/50 hint', '6 XP', '1 reveal-answer hint', '10 XP + 1 random hint'],
  es: ['1 XP', '2 XP', '3 XP', '1 ayuda 50/50', '6 XP', '1 ayuda de respuesta', '10 XP + 1 ayuda aleatoria'],
  fr: ['1 XP', '2 XP', '3 XP', '1 indice 50/50', '6 XP', '1 indice réponse', '10 XP + 1 indice aléatoire'],
  de: ['1 XP', '2 XP', '3 XP', '1× 50/50-Hilfe', '6 XP', '1× Antwort-Hilfe', '10 XP + 1 zufällige Hilfe'],
} as const;

export default function DailyRewardModal({ reward, locale, onClose }: { reward: DailyRewardResult; locale: SupportedLocale; onClose: () => void }) {
  const scale = useRef(new Animated.Value(0.86)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const rewardScale = useRef(new Animated.Value(0.75)).current;
  const xpProgress = useRef(new Animated.Value(0)).current;
  const [displayedXp, setDisplayedXp] = React.useState(0);
  const t = copy[locale];
  const rewards = dayRewards[locale];
  const isItalian = locale === 'it';
  const factTitle = isItalian ? reward.fact.title : (reward.fact.titleEn ?? reward.fact.title);
  const factDescription = isItalian ? reward.fact.description : (reward.fact.descriptionEn ?? reward.fact.description);

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scale, { toValue: 1, useNativeDriver: true, damping: 14, stiffness: 150 }),
      Animated.timing(opacity, { toValue: 1, duration: 220, useNativeDriver: true }),
    ]).start();

    const listenerId = xpProgress.addListener(({ value }) => setDisplayedXp(Math.round(value)));
    Animated.sequence([
      Animated.delay(180),
      Animated.parallel([
        Animated.spring(rewardScale, { toValue: 1, useNativeDriver: true, damping: 9, stiffness: 170 }),
        Animated.timing(xpProgress, { toValue: reward.xpAwarded, duration: 950, easing: Easing.out(Easing.cubic), useNativeDriver: false }),
      ]),
    ]).start();
    return () => xpProgress.removeListener(listenerId);
  }, [opacity, scale, rewardScale, xpProgress, reward.xpAwarded]);

  const rewardLine = [
    reward.xpAwarded > 0 ? `+${reward.xpAwarded} ${t.xp}` : '',
    reward.hintKind === 'fiftyFifty' ? `+1 ${t.hint50}` : '',
    reward.hintKind === 'revealAnswer' ? `+1 ${t.hintAnswer}` : '',
  ].filter(Boolean).join('  ·  ');

  return (
    <Modal transparent visible animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.backdrop}>
        <Animated.View style={[styles.panel, { opacity, transform: [{ scale }] }]}>
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
            <View style={styles.header}>
              <Text style={styles.eyebrow}>KIT & KICK</Text>
              <Text style={styles.title}>{t.title}</Text>
              <Text style={styles.subtitle}>{t.subtitle}</Text>
            </View>

            <View style={styles.rewardCard}>
              <Text style={styles.dayLabel}>{t.day} {reward.day} / 7</Text>
              <Animated.View style={[styles.rewardHighlight, { transform: [{ scale: rewardScale }] }]}>
                {reward.xpAwarded > 0 && (
                  <View style={styles.xpCelebration}>
                    <Text style={styles.xpSpark}>✦</Text>
                    <Animated.Text style={styles.xpNumber}>+{displayedXp}</Animated.Text>
                    <Text style={styles.xpLabel}>{t.xp}</Text>
                    <Text style={styles.xpSpark}>✦</Text>
                  </View>
                )}
                {reward.hintKind && <Text style={styles.rewardValue}>{reward.hintKind === 'fiftyFifty' ? `+1 ${t.hint50}` : `+1 ${t.hintAnswer}`}</Text>}
              </Animated.View>
            </View>

            <Text style={styles.sectionTitle}>{t.progress}</Text>
            <View style={styles.daysGrid}>
              {rewards.map((label, index) => {
                const day = index + 1;
                const completed = day <= reward.day;
                return (
                  <View key={day} style={[styles.dayCell, completed && styles.dayCellDone, day === reward.day && styles.dayCellCurrent]}>
                    <Text style={[styles.dayNumber, completed && styles.dayNumberDone]}>{day}</Text>
                    <Text style={[styles.dayReward, completed && styles.dayRewardDone]}>{label}</Text>
                  </View>
                );
              })}
            </View>

            <Text style={styles.sectionTitle}>{t.fact}</Text>
            <View style={styles.factCard}>
              <View style={styles.factCopy}>
                <Text style={styles.factDate}>{reward.fact.eventDate}</Text>
                <Text style={styles.factTitle}>{factTitle}</Text>
                <Text style={styles.factDescription}>{factDescription}</Text>
                <Pressable onPress={() => void Linking.openURL(reward.fact.sourceUrl)} accessibilityRole="link">
                  <Text style={styles.source}>{t.source} ↗</Text>
                </Pressable>
              </View>
            </View>

            <Text style={styles.tomorrow}>{t.tomorrow}</Text>
            <Pressable onPress={onClose} style={styles.closeButton} accessibilityRole="button">
              <Text style={styles.closeText}>{t.close}</Text>
            </Pressable>
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(2, 8, 18, 0.88)', justifyContent: 'center', alignItems: 'center', padding: 18 },
  panel: { width: '100%', maxWidth: 520, maxHeight: '92%', backgroundColor: '#0E2038', borderRadius: 24, borderWidth: 1, borderColor: '#315477', overflow: 'hidden' },
  content: { padding: 18, paddingBottom: 20 },
  header: { alignItems: 'center', marginBottom: 14 },
  eyebrow: { color: '#78C9F5', fontSize: 9, fontWeight: '900', letterSpacing: 2 },
  title: { color: '#FFFFFF', fontSize: 22, fontWeight: '900', letterSpacing: 0.6, marginTop: 6, textAlign: 'center' },
  subtitle: { color: '#A8BBD0', fontSize: 11, marginTop: 4 },
  rewardCard: { backgroundColor: '#173451', borderColor: '#D8A93B', borderWidth: 1, borderRadius: 16, padding: 14, alignItems: 'center', marginBottom: 16 },
  dayLabel: { color: '#F3C75B', fontSize: 10, fontWeight: '900', letterSpacing: 1.2 },
  rewardHighlight: { alignItems: 'center', width: '100%', marginTop: 7 },
  xpCelebration: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9, paddingVertical: 5 },
  xpSpark: { color: '#FFE28A', fontSize: 22, fontWeight: '900' },
  xpNumber: { color: '#FFE28A', fontSize: 36, lineHeight: 42, fontWeight: '900', textAlign: 'center', textShadowColor: 'rgba(255, 202, 71, 0.55)', textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 12 },
  xpLabel: { color: '#FFFFFF', fontSize: 17, fontWeight: '900' },
  rewardValue: { color: '#FFFFFF', fontSize: 16, lineHeight: 22, fontWeight: '900', textAlign: 'center', marginTop: 5 },
  sectionTitle: { color: '#8FCDF0', fontSize: 10, fontWeight: '900', letterSpacing: 1.2, marginBottom: 8, marginTop: 3 },
  daysGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: 15, gap: 6 },
  dayCell: { width: '23.5%', minHeight: 58, borderRadius: 10, borderWidth: 1, borderColor: '#29445F', backgroundColor: '#132A43', padding: 7 },
  dayCellDone: { borderColor: '#4C8A75', backgroundColor: '#173B3C' },
  dayCellCurrent: { borderColor: '#F3C75B', borderWidth: 2 },
  dayNumber: { color: '#8CA2BA', fontSize: 9, fontWeight: '900' },
  dayNumberDone: { color: '#F3C75B' },
  dayReward: { color: '#A9B8C9', fontSize: 8, lineHeight: 11, marginTop: 4, fontWeight: '700' },
  dayRewardDone: { color: '#FFFFFF' },
  factCard: { borderRadius: 15, borderWidth: 1, borderColor: '#3B5D7D', overflow: 'hidden', backgroundColor: '#132A43' },
  factCopy: { padding: 17 },
  factDate: { color: '#F3C75B', fontSize: 11, fontWeight: '900', letterSpacing: 1.1 },
  factTitle: { color: '#FFFFFF', fontSize: 20, lineHeight: 26, fontWeight: '900', marginTop: 8 },
  factDescription: { color: '#D1DCE8', fontSize: 16, lineHeight: 25, marginTop: 11 },
  source: { color: '#8FCDF0', fontSize: 11, fontWeight: '900', letterSpacing: 0.7, marginTop: 13 },
  tomorrow: { color: '#A8BBD0', fontSize: 10, textAlign: 'center', lineHeight: 15, marginTop: 14 },
  closeButton: { backgroundColor: '#1687D9', borderRadius: 12, paddingVertical: 13, alignItems: 'center', marginTop: 12 },
  closeText: { color: '#FFFFFF', fontSize: 11, fontWeight: '900', letterSpacing: 1 },
});
