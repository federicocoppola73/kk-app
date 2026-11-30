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
  const celebrationProgress = useRef(new Animated.Value(0)).current;
  const summaryOpacity = useRef(new Animated.Value(0)).current;
  const [celebrationVisible, setCelebrationVisible] = React.useState(true);
  const t = copy[locale];
  const rewards = dayRewards[locale];
  const isItalian = locale === 'it';
  const factTitle = isItalian ? reward.fact.title : (reward.fact.titleEn ?? reward.fact.title);
  const factDescription = isItalian ? reward.fact.description : (reward.fact.descriptionEn ?? reward.fact.description);
  const burstAngles = Array.from({ length: 14 }, (_, index) => (Math.PI * 2 * index) / 14);
  const burstStyles = burstAngles.map((angle, index) => ({
    left: '50%' as const,
    top: '48%' as const,
    opacity: celebrationProgress.interpolate({ inputRange: [0, 0.18, 1], outputRange: [0, 1, 0] }),
    transform: [
      { translateX: celebrationProgress.interpolate({ inputRange: [0, 1], outputRange: [0, Math.cos(angle) * (index % 2 ? 92 : 72)] }) },
      { translateY: celebrationProgress.interpolate({ inputRange: [0, 1], outputRange: [0, Math.sin(angle) * (index % 2 ? 92 : 72)] }) },
      { scale: celebrationProgress.interpolate({ inputRange: [0, 0.35, 1], outputRange: [0.2, 1.15, 0.55] }) },
    ],
  }));

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scale, { toValue: 1, useNativeDriver: true, damping: 14, stiffness: 150 }),
      Animated.timing(opacity, { toValue: 1, duration: 220, useNativeDriver: true }),
    ]).start();

    Animated.sequence([
      Animated.delay(180),
      Animated.timing(celebrationProgress, { toValue: 1, duration: 1150, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]).start(({ finished }) => {
      if (finished) {
        setCelebrationVisible(false);
        Animated.timing(summaryOpacity, { toValue: 1, duration: 320, useNativeDriver: true }).start();
      }
    });
  }, [opacity, scale, celebrationProgress, summaryOpacity]);

  return (
    <Modal transparent visible animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.backdrop}>
        <Animated.View style={[styles.panel, { opacity, transform: [{ scale }] }]}>
          {celebrationVisible && (
            <View pointerEvents="none" style={styles.celebrationLayer}>
              <View style={styles.fireworkCore}>
                {burstStyles.map((burstStyle, index) => (
                  <Animated.Text key={index} style={[styles.fireworkParticle, burstStyle]}>
                    {index % 3 === 0 ? '✦' : index % 3 === 1 ? '•' : '✧'}
                  </Animated.Text>
                ))}
              </View>
              <Animated.View style={[styles.celebrationMessage, { opacity: celebrationProgress.interpolate({ inputRange: [0, 0.12, 0.72, 1], outputRange: [0, 1, 1, 0] }) }]}>
                <Text style={styles.celebrationKicker}>KIT & KICK</Text>
                <Text style={styles.celebrationTitle}>{reward.xpAwarded > 0 ? `+${reward.xpAwarded} ${t.xp}` : 'PREMIO SBLOCCATO!'}</Text>
                {reward.hintKind && <Text style={styles.celebrationReward}>{reward.hintKind === 'fiftyFifty' ? `+1 ${t.hint50}` : `+1 ${t.hintAnswer}`}</Text>}
                <Text style={styles.celebrationSubtitle}>✦  {t.title}  ✦</Text>
              </Animated.View>
            </View>
          )}
          <Animated.View style={{ opacity: summaryOpacity, flexShrink: 1 }}>
            <ScrollView style={styles.scrollArea} showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
              <View style={styles.header}>
                <Text style={styles.eyebrow}>KIT & KICK</Text>
                <Text style={styles.title}>{t.title}</Text>
                <Text style={styles.subtitle}>{t.subtitle}</Text>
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
            </ScrollView>
          </Animated.View>
          <View style={styles.footer}>
            <Pressable onPress={onClose} style={styles.closeButton} accessibilityRole="button">
              <Text style={styles.closeText}>{t.close}</Text>
            </Pressable>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(2, 8, 18, 0.88)', justifyContent: 'center', alignItems: 'center', padding: 12 },
  panel: { width: '100%', maxWidth: 520, maxHeight: '94%', backgroundColor: '#0E2038', borderRadius: 24, borderWidth: 1, borderColor: '#315477', overflow: 'hidden' },
  scrollArea: { flexShrink: 1 },
  celebrationLayer: { ...StyleSheet.absoluteFillObject, zIndex: 5, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(7, 20, 36, 0.96)' },
  fireworkCore: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 },
  fireworkParticle: { position: 'absolute', marginLeft: -12, marginTop: -18, color: '#FFD76A', fontSize: 28, fontWeight: '900', textShadowColor: 'rgba(255, 190, 55, 0.9)', textShadowRadius: 16 },
  celebrationMessage: { alignItems: 'center', paddingHorizontal: 20 },
  celebrationKicker: { color: '#8FCDF0', fontSize: 12, fontWeight: '900', letterSpacing: 3 },
  celebrationTitle: { color: '#FFE28A', fontSize: 38, lineHeight: 46, fontWeight: '900', textAlign: 'center', marginTop: 10, textShadowColor: 'rgba(255, 202, 71, 0.65)', textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 15 },
  celebrationReward: { color: '#FFFFFF', fontSize: 17, fontWeight: '900', textAlign: 'center', marginTop: 7 },
  celebrationSubtitle: { color: '#C6D8E9', fontSize: 11, fontWeight: '800', letterSpacing: 1.4, marginTop: 22 },
  content: { padding: 16, paddingBottom: 8 },
  footer: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 14, borderTopWidth: 1, borderTopColor: '#29445F', backgroundColor: '#0E2038' },
  header: { alignItems: 'center', marginBottom: 10 },
  eyebrow: { color: '#78C9F5', fontSize: 9, fontWeight: '900', letterSpacing: 2 },
  title: { color: '#FFFFFF', fontSize: 20, fontWeight: '900', letterSpacing: 0.6, marginTop: 5, textAlign: 'center' },
  subtitle: { color: '#A8BBD0', fontSize: 11, marginTop: 3 },
  sectionTitle: { color: '#8FCDF0', fontSize: 11, fontWeight: '900', letterSpacing: 1.1, marginBottom: 7, marginTop: 2 },
  daysGrid: { flexDirection: 'row', flexWrap: 'nowrap', marginBottom: 15, gap: 4 },
  dayCell: { flex: 1, minWidth: 0, height: 94, borderRadius: 10, borderWidth: 1, borderColor: '#29445F', backgroundColor: '#132A43', paddingHorizontal: 3, paddingVertical: 8, alignItems: 'center', justifyContent: 'center' },
  dayCellDone: { borderColor: '#4C8A75', backgroundColor: '#173B3C' },
  dayCellCurrent: { borderColor: '#F3C75B', borderWidth: 2 },
  dayNumber: { color: '#8CA2BA', fontSize: 12, fontWeight: '900', marginBottom: 7 },
  dayNumberDone: { color: '#F3C75B' },
  dayReward: { color: '#A9B8C9', fontSize: 10, lineHeight: 13, fontWeight: '800', textAlign: 'center' },
  dayRewardDone: { color: '#FFFFFF' },
  factCard: { borderRadius: 15, borderWidth: 1, borderColor: '#3B5D7D', overflow: 'hidden', backgroundColor: '#132A43' },
  factCopy: { padding: 14 },
  factDate: { color: '#F3C75B', fontSize: 11, fontWeight: '900', letterSpacing: 1.1 },
  factTitle: { color: '#FFFFFF', fontSize: 20, lineHeight: 26, fontWeight: '900', marginTop: 8 },
  factDescription: { color: '#D1DCE8', fontSize: 16, lineHeight: 25, marginTop: 11 },
  source: { color: '#8FCDF0', fontSize: 11, fontWeight: '900', letterSpacing: 0.7, marginTop: 13 },
  tomorrow: { color: '#D5E4F2', fontSize: 14, fontWeight: '800', textAlign: 'center', lineHeight: 20, marginTop: 15, paddingHorizontal: 8 },
  closeButton: { backgroundColor: '#1687D9', borderRadius: 12, paddingVertical: 12, alignItems: 'center' },
  closeText: { color: '#FFFFFF', fontSize: 12, fontWeight: '900', letterSpacing: 1 },
});
