import React, { useState } from 'react';
import { Image, Linking, Pressable, SafeAreaView, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme/colors';
import type { SupportedLocale } from '../i18n/locales';
import { translations } from '../i18n/translations';
import { subscribeHintInventory, type HintInventory } from '../services/quizHints';
import { DAILY_FACTS } from '../data/dailyFacts';
import { subscribeChallengeProgress, type ChallengeProgress } from '../services/challenges';

export default function HomeScreen({ initialTab = 'home', onTabChange, locale, xp, level, onStartPlayerQuiz, onStartClubQuiz, onStartStadiumQuiz, onStartCareerQuiz, onOpenSettings, onOpenProfile, onOpenLeaderboard, rank, nationalRank, pointsGlobalRank, pointsNationalRank, countryCode }: { initialTab?: 'home' | 'challenges' | 'play'; onTabChange: (tab: 'home' | 'challenges' | 'play') => void; locale: SupportedLocale; xp: number | null; level: number | null; rank: number | null; nationalRank: number | null; pointsGlobalRank: number | null; pointsNationalRank: number | null; countryCode: string | null; onStartPlayerQuiz: () => void; onStartClubQuiz: () => void; onStartStadiumQuiz: () => void; onStartCareerQuiz: () => void; onOpenSettings: () => void; onOpenProfile: () => void; onOpenLeaderboard: (metric: 'xp' | 'points', scope: 'global' | 'national') => void }) {
  const t = translations[locale];
  const [challengeProgress, setChallengeProgress] = useState<ChallengeProgress>({ dailyDate: null, dailyCompleted: false, weekStart: null, weeklyCount: 0, weeklyCompleted: false });
  React.useEffect(() => subscribeChallengeProgress(setChallengeProgress, (error) => console.warn('Unable to load challenge progress:', error)), []);
  const [hintInventory, setHintInventory] = useState<HintInventory>({ fiftyFifty: 0, revealAnswer: 0 });
  React.useEffect(() => subscribeHintInventory(setHintInventory, (error) => console.warn('Unable to load hint inventory:', error)), []);
  const [activeTab, setActiveTab] = useState<'home' | 'challenges' | 'play'>(initialTab);
  React.useEffect(() => { setActiveTab(initialTab); }, [initialTab]);
  const changeTab = (tab: 'home' | 'challenges' | 'play') => { setActiveTab(tab); onTabChange(tab); };
  const romeDateParts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
  const romeDateValues = Object.fromEntries(romeDateParts.filter((part) => part.type !== 'literal').map((part) => [part.type, part.value]));
  const romeDate = `${romeDateValues.year}-${romeDateValues.month}-${romeDateValues.day}`;
  const [factYear, factMonth, factDay] = romeDate.split('-').map(Number);
  const factIndex = Math.floor(Date.UTC(factYear, factMonth - 1, factDay) / 86400000) % DAILY_FACTS.length;
  const dailyFact = DAILY_FACTS[factIndex];
  const todayKey = romeDate;
  const todayDate = new Date(Date.UTC(factYear, factMonth - 1, factDay));
  const mondayDate = new Date(todayDate);
  mondayDate.setUTCDate(todayDate.getUTCDate() - ((todayDate.getUTCDay() + 6) % 7));
  const currentWeekStart = mondayDate.toISOString().slice(0, 10);
  const dailyDone = challengeProgress.dailyDate === todayKey && challengeProgress.dailyCompleted;
  const weeklyCount = challengeProgress.weekStart === currentWeekStart ? challengeProgress.weeklyCount : 0;
  const weeklyDone = challengeProgress.weekStart === currentWeekStart && challengeProgress.weeklyCompleted;
  const tabLabels = ({it:{home:'HOME',challenges:'SFIDE',play:'GIOCA',profile:'PROFILO'},en:{home:'HOME',challenges:'CHALLENGES',play:'PLAY',profile:'PROFILE'},es:{home:'INICIO',challenges:'RETOS',play:'JUGAR',profile:'PERFIL'},fr:{home:'ACCUEIL',challenges:'DÉFIS',play:'JOUER',profile:'PROFIL'},de:{home:'START',challenges:'CHALLENGES',play:'SPIELEN',profile:'PROFIL'}} as const)[locale];

  const modes = [
    { number: '01', title: t.playerTitle, detail: t.playerDetail, tag: t.photoQuiz },
    { number: '02', title: t.clubTitle, detail: t.clubDetail, tag: t.clubKnowledge },
    { number: '03', title: t.careerTitle, detail: t.careerDetail, tag: t.proChallenge },
    { number: '04', title: t.stadiumTitle, detail: t.stadiumDetail, tag: t.stadiumKnowledge },
  ];

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.topBar}>
          <View>
            <Text style={styles.brand}>KIT <Text style={styles.brandAccent}>&</Text> KICK</Text>
            <Text style={styles.kicker}>{t.kicker}</Text>
          </View>
          <View style={styles.actions}>
            <Pressable onPress={onOpenProfile} accessibilityRole="button" accessibilityLabel={({it:'Profilo',en:'Profile',es:'Perfil',fr:'Profil',de:'Profil'} as const)[locale]} style={styles.profile}>
              <View style={styles.personIcon}>
                <View style={styles.personHead} />
                <View style={styles.personBody} />
              </View>
            </Pressable>
            <Pressable onPress={onOpenSettings} accessibilityRole="button" accessibilityLabel={t.settingsTitle} style={styles.settings}>
              <Text style={styles.settingsGlyph}>⚙</Text>
            </Pressable>
          </View>
        </View>

        {activeTab === 'home' ? <View style={styles.hero}>
          <View style={styles.heroIntro}>
            <Image source={require('../../assets/brand/icon.png')} style={styles.heroLogo} resizeMode="contain" />
            <View style={styles.heroCopy}>
              <Text style={styles.overline}>{t.overline}</Text>
              <Text style={styles.headline}>{t.headline}</Text>
            </View>
          </View>
          <Text style={styles.subhead}>{t.subhead}</Text>
          <View style={styles.statsRow}>
            <View style={styles.stat}>
              <Text style={styles.statValue}>LVL {level === null ? '--' : String(level).padStart(2, '0')}</Text>
              <Text style={styles.statLabel}>{t.rookie}</Text>
            </View>
            <View style={styles.stat}>
              <Text style={styles.statValue}>{xp === null ? '—' : xp.toLocaleString()} XP</Text>
              <Text style={styles.statLabel}>{t.totalXp}</Text>
            </View>
            <View style={styles.rankBlock}>
              <Text style={styles.rankMetric}>XP</Text>
              <Pressable onPress={() => onOpenLeaderboard('xp', 'global')} style={styles.rankCell} accessibilityRole="button">
                <Text style={styles.rankValue}>{rank === null ? '—' : `#${rank}`}</Text>
                <Text style={styles.statLabel}>{({it:'GLOBALE',en:'GLOBAL',es:'GLOBAL',fr:'MONDIAL',de:'WELTWEIT'} as const)[locale]}  ›</Text>
              </Pressable>
              <Pressable onPress={() => onOpenLeaderboard('xp', 'national')} style={styles.rankCell} accessibilityRole="button">
                <Text style={styles.rankValue}>{nationalRank === null ? '—' : `#${nationalRank}`}</Text>
                <Text style={styles.statLabel}>{({it:'NAZIONALE',en:'NATIONAL',es:'NACIONAL',fr:'NATIONAL',de:'NATIONAL'} as const)[locale]}  ›</Text>
              </Pressable>
            </View>
            <View style={styles.rankBlock}>
              <Text style={styles.rankMetric}>{({it:'PUNTI',en:'POINTS',es:'PUNTOS',fr:'POINTS',de:'PUNKTE'} as const)[locale]}</Text>
              <Pressable onPress={() => onOpenLeaderboard('points', 'global')} style={styles.rankCell} accessibilityRole="button">
                <Text style={styles.rankValue}>{pointsGlobalRank === null ? '—' : `#${pointsGlobalRank}`}</Text>
                <Text style={styles.statLabel}>{({it:'GLOBALE',en:'GLOBAL',es:'GLOBAL',fr:'MONDIAL',de:'WELTWEIT'} as const)[locale]}  ›</Text>
              </Pressable>
              <Pressable onPress={() => onOpenLeaderboard('points', 'national')} style={styles.rankCell} accessibilityRole="button">
                <Text style={styles.rankValue}>{pointsNationalRank === null ? '—' : `#${pointsNationalRank}`}</Text>
                <Text style={styles.statLabel}>{({it:'NAZIONALE',en:'NATIONAL',es:'NACIONAL',fr:'NATIONAL',de:'NATIONAL'} as const)[locale]}  ›</Text>
              </Pressable>
            </View>
          </View>
        </View> : null}

        {activeTab === 'home' ? <>
          <View style={styles.inventoryHeading}><Text style={styles.sectionTitle}>{({it:'I TUOI AIUTI',en:'YOUR HINTS',es:'TUS AYUDAS',fr:'VOS JOKERS',de:'DEINE HILFEN'} as const)[locale]}</Text><Text style={styles.sectionMeta}>MAX 5</Text></View>
          <View style={styles.inventoryRow}>
            <View style={styles.inventoryCard}><Text style={styles.inventoryIcon}>½</Text><View><Text style={styles.inventoryValue}>{hintInventory.fiftyFifty}/5</Text><Text style={styles.inventoryLabel}>50/50</Text></View></View>
            <View style={styles.inventoryCard}><Text style={styles.inventoryIcon}>✓</Text><View><Text style={styles.inventoryValue}>{hintInventory.revealAnswer}/5</Text><Text style={styles.inventoryLabel}>{({it:'RISPOSTA',en:'ANSWER',es:'RESPUESTA',fr:'RÉPONSE',de:'ANTWORT'} as const)[locale]}</Text></View></View>
          </View>
        </> : null}

        {activeTab === 'play' ? <>
        <View style={styles.sectionHeading}>
          <Text style={styles.sectionTitle}>{t.chooseChallenge}</Text>
          <Text style={styles.sectionMeta}>{t.gameModes}</Text>
        </View>

        {activeTab === 'play' && <Pressable onPress={() => changeTab('home')} style={styles.challengeBack} accessibilityRole="button" accessibilityLabel={({it:'Torna alla Home',en:'Back to Home',es:'Volver al inicio',fr:"Retour à l'accueil",de:'Zurück zur Startseite'} as const)[locale]}>
          <Text style={styles.challengeBackText}>←  {({it:'TORNA ALLA HOME',en:'BACK TO HOME',es:'VOLVER AL INICIO',fr:'RETOUR À L’ACCUEIL',de:'ZURÜCK ZUM START'} as const)[locale]}</Text>
        </Pressable>}
        <View style={styles.modeGrid}>
          {modes.map((mode) => (
            <Pressable key={mode.number} onPress={mode.number === '01' ? onStartPlayerQuiz : mode.number === '02' ? onStartClubQuiz : mode.number === '03' ? onStartCareerQuiz : onStartStadiumQuiz} style={({ pressed }) => [styles.modeCard, pressed && styles.modeCardPressed]}>
              <View style={styles.modeTop}>
                <Text style={styles.modeNumber}>{mode.number}</Text>
                <Text style={styles.modeTag}>{mode.tag}</Text>
              </View>
              <Text style={styles.modeTitle}>{mode.title}</Text>
              <Text style={styles.modeDetail}>{mode.detail}</Text>
              <View style={styles.modeFooter}>
                <Text style={styles.playLabel}>{t.playMode}</Text>
                <Text style={styles.arrow}>↗</Text>
              </View>
            </Pressable>
          ))}
        </View>

        </> : activeTab === 'challenges' ? <View style={styles.challengePanel}>
          <Pressable onPress={() => changeTab('home')} style={styles.challengeBack} accessibilityRole="button" accessibilityLabel={({it:'Torna alla Home',en:'Back to Home',es:'Volver al inicio',fr:"Retour à l'accueil",de:'Zurück zur Startseite'} as const)[locale]}>
            <Text style={styles.challengeBackText}>←  {({it:'TORNA ALLA HOME',en:'BACK TO HOME',es:'VOLVER AL INICIO',fr:'RETOUR À L’ACCUEIL',de:'ZURÜCK ZUM START'} as const)[locale]}</Text>
          </Pressable>
          <Text style={styles.challengeEyebrow}>{tabLabels.challenges}</Text>
          <Text style={styles.challengeTitle}>{({it:'OGNI PARTITA CONTA',en:'EVERY MATCH COUNTS',es:'CADA PARTIDO CUENTA',fr:'CHAQUE MATCH COMPTE',de:'JEDES SPIEL ZÄHLT'} as const)[locale]}</Text>
          <Text style={styles.challengeDescription}>{({it:'Completa le missioni e guadagna XP bonus giocando alle modalità di Kit & Kick.',en:'Complete missions and earn bonus XP by playing Kit & Kick modes.',es:'Completa misiones y gana XP extra jugando a Kit & Kick.',fr:'Terminez des missions et gagnez des XP bonus en jouant à Kit & Kick.',de:'Schließe Missionen ab und verdiene Bonus-XP beim Spielen von Kit & Kick.'} as const)[locale]}</Text>
          <Pressable disabled={dailyDone} onPress={() => changeTab('play')} style={({ pressed }) => [styles.challengeItem, dailyDone && styles.challengeItemCompleted, pressed && !dailyDone && styles.modeCardPressed]} accessibilityRole="button" accessibilityState={{ disabled: dailyDone }} accessibilityLabel={dailyDone ? ({it:'Missione giornaliera completata: bonus di 5 XP accreditato',en:'Daily mission completed: 5 XP bonus awarded',es:'Misión diaria completada: bonus de 5 XP acreditado',fr:'Mission quotidienne terminée : bonus de 5 XP crédité',de:'Tagesmission abgeschlossen: 5 XP Bonus gutgeschrieben'} as const)[locale] : ({it:'Scegli una modalità per la missione giornaliera',en:'Choose a mode for the daily mission',es:'Elegir un modo para la misión diaria',fr:'Choisir un mode pour la mission quotidienne',de:'Modus für die Tagesmission wählen'} as const)[locale]}>
            <Text style={styles.challengeIcon}>⚡</Text>
            <View style={styles.challengeCopy}>
              <Text style={styles.challengeItemTitle}>{({it:'Missione giornaliera',en:'Daily mission',es:'Misión diaria',fr:'Mission quotidienne',de:'Tagesmission'} as const)[locale]}</Text>
              <Text style={styles.challengeItemDetail}>{({it:'Completa 1 quiz oggi',en:'Complete 1 quiz today',es:'Completa 1 quiz hoy',fr:'Terminez 1 quiz aujourd’hui',de:'Schließe heute 1 Quiz ab'} as const)[locale]}</Text>
              <View style={styles.challengeTrack}><View style={[styles.challengeFill, { width: dailyDone ? '100%' : '0%' }]} /></View><Text style={styles.challengeProgressText}>{dailyDone ? '1/1' : '0/1'} {({it:'quiz completati',en:'quizzes completed',es:'quizzes completados',fr:'quiz terminés',de:'Quiz abgeschlossen'} as const)[locale]}</Text>
            </View>
            <View style={styles.challengeRewardBlock}><Text style={styles.challengeReward}>+5 XP</Text><Text style={styles.challengeStatus}>{dailyDone ? '✓' : '0/1'}</Text><Text style={styles.challengeSelect}>{dailyDone ? ({it:'BONUS ACCREDITATO',en:'BONUS AWARDED',es:'BONO ACREDITADO',fr:'BONUS CRÉDITÉ',de:'BONUS GUTGESCHRIEBEN'} as const)[locale] : ({it:'SCEGLI ›',en:'SELECT ›',es:'ELEGIR ›',fr:'CHOISIR ›',de:'WÄHLEN ›'} as const)[locale]}</Text></View>
          </Pressable>
          <Pressable onPress={() => changeTab('play')} style={({ pressed }) => [styles.challengeItem, pressed && styles.modeCardPressed]} accessibilityRole="button" accessibilityLabel={({it:'Scegli una modalità per l’obiettivo settimanale',en:'Choose a mode for the weekly objective',es:'Elegir un modo para el objetivo semanal',fr:'Choisir un mode pour l’objectif hebdomadaire',de:'Modus für das Wochenziel wählen'} as const)[locale]}>
            <Text style={styles.challengeIcon}>🏆</Text>
            <View style={styles.challengeCopy}>
              <Text style={styles.challengeItemTitle}>{({it:'Obiettivo settimanale',en:'Weekly objective',es:'Objetivo semanal',fr:'Objectif hebdomadaire',de:'Wochenziel'} as const)[locale]}</Text>
              <Text style={styles.challengeItemDetail}>{({it:'Completa 5 quiz questa settimana',en:'Complete 5 quizzes this week',es:'Completa 5 quizzes esta semana',fr:'Terminez 5 quiz cette semaine',de:'Schließe diese Woche 5 Quizze ab'} as const)[locale]}</Text>
              <View style={styles.challengeTrack}><View style={[styles.challengeFill, { width: `${weeklyDone ? 100 : weeklyCount * 20}%` }]} /></View><Text style={styles.challengeProgressText}>{weeklyCount}/5 {({it:'quiz completati questa settimana',en:'quizzes completed this week',es:'quizzes completados esta semana',fr:'quiz terminés cette semaine',de:'Quiz diese Woche abgeschlossen'} as const)[locale]}</Text>
            </View>
            <View style={styles.challengeRewardBlock}><Text style={styles.challengeReward}>+20 XP</Text><Text style={styles.challengeStatus}>{weeklyDone ? '✓' : `${weeklyCount}/5`}</Text><Text style={styles.challengeSelect}>{({it:'SCEGLI ›',en:'SELECT ›',es:'ELEGIR ›',fr:'CHOISIR ›',de:'WÄHLEN ›'} as const)[locale]}</Text></View>
          </Pressable>
          <Text style={styles.challengeNote}>{({it:'Le ricompense vengono aggiunte automaticamente al termine del quiz.',en:'Rewards are added automatically when a quiz ends.',es:'Las recompensas se añaden automáticamente al terminar el quiz.',fr:'Les récompenses sont ajoutées automatiquement à la fin du quiz.',de:'Belohnungen werden nach Abschluss eines Quiz automatisch gutgeschrieben.'} as const)[locale]}</Text>
        </View> : <>
        <Pressable onPress={() => changeTab('challenges')} accessibilityRole="button" accessibilityLabel={t.dailyChallenge} style={({ pressed }) => [styles.dailyCard, pressed && styles.modeCardPressed]}>
          <View style={styles.dailyBadge}><Text style={styles.dailyBadgeText}>{t.daily}</Text></View>
          <View style={styles.dailyCopy}>
            <Text style={styles.dailyTitle}>{t.dailyChallenge}</Text>
            <Text style={styles.dailyText}>{t.dailyText}</Text>
          </View>
          <Text style={styles.dailyArrow}>→</Text>
        </Pressable>
        <View style={styles.factCard}>
          <Text style={styles.factEyebrow}>{({it:'CURIOSITÀ DEL GIORNO',en:'FOOTBALL FACT OF THE DAY',es:'CURIOSIDAD DEL DÍA',fr:'LE SAVIEZ-VOUS ?',de:'FUSSBALL-FAKT DES TAGES'} as const)[locale]}</Text>
          <Text style={styles.factTitle}>{locale === 'it' ? dailyFact.title : dailyFact.titleEn}</Text>
          <Text style={styles.factDescription}>{locale === 'it' ? dailyFact.description : dailyFact.descriptionEn}</Text>
          <Pressable onPress={() => void Linking.openURL(dailyFact.sourceUrl)} accessibilityRole="link"><Text style={styles.factSource}>{({it:'LEGGI LA FONTE FIFA / UEFA ↗',en:'READ FIFA / UEFA SOURCE ↗',es:'VER FUENTE FIFA / UEFA ↗',fr:'SOURCE FIFA / UEFA ↗',de:'FIFA- / UEFA-QUELLE ↗'} as const)[locale]}</Text></Pressable>
        </View>

        </>}

        <View style={styles.footer}>
          <Text style={styles.footerText}>{t.slogan}</Text>
          <Text style={styles.version}>{t.preview}</Text>
        </View>
      </ScrollView>
      <View style={styles.tabBar}>
        <Pressable onPress={() => changeTab('home')} style={styles.tab}><Text style={[styles.tabIcon, activeTab === 'home' && styles.tabActive]}>⌂</Text><Text style={[styles.tabLabel, activeTab === 'home' && styles.tabActive]}>{tabLabels.home}</Text></Pressable>
        <Pressable onPress={() => changeTab('challenges')} style={styles.tab}><Text style={[styles.tabIcon, activeTab === 'challenges' && styles.tabActive]}>⚑</Text><Text style={[styles.tabLabel, activeTab === 'challenges' && styles.tabActive]}>{tabLabels.challenges}</Text></Pressable>
        <Pressable onPress={() => changeTab('play')} style={styles.tab}><Text style={[styles.tabIcon, activeTab === 'play' && styles.tabActive]}>⚽</Text><Text style={[styles.tabLabel, activeTab === 'play' && styles.tabActive]}>{tabLabels.play}</Text></Pressable>
        <Pressable onPress={onOpenProfile} style={styles.tab}><Text style={styles.tabIcon}>♙</Text><Text style={styles.tabLabel}>{tabLabels.profile}</Text></Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.midnightNavy },
  content: { paddingHorizontal: 16, paddingTop: (StatusBar.currentHeight ?? 0) + 8, paddingBottom: 48 },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  brand: { color: colors.white, fontSize: 22, fontWeight: '900', letterSpacing: 1.5 },
  brandAccent: { color: colors.iceBlue },
  kicker: { color: colors.muted, fontSize: 9, fontWeight: '800', letterSpacing: 1.8, marginTop: 3 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  profile: { width: 42, height: 42, borderRadius: 14, borderWidth: 1, borderColor: colors.electricBlue, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  personIcon: { width: 24, height: 24, alignItems: 'center', justifyContent: 'flex-end' },
  personHead: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.iceBlue, marginBottom: 2 },
  personBody: { width: 17, height: 10, borderTopLeftRadius: 9, borderTopRightRadius: 9, backgroundColor: colors.iceBlue },
  settings: { width: 42, height: 42, borderRadius: 14, borderWidth: 1, borderColor: '#294968', backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  settingsGlyph: { color: colors.white, fontSize: 22 },
  hero: { backgroundColor: '#102746', borderRadius: 22, borderWidth: 1, borderColor: '#1D4268', padding: 14, marginBottom: 13 },
  heroIntro: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  heroLogo: { width: 76, height: 76, borderRadius: 16 },
  heroCopy: { flex: 1 },
  overline: { color: colors.iceBlue, fontSize: 9, fontWeight: '900', letterSpacing: 1.5 },
  headline: { color: colors.white, fontSize: 19, lineHeight: 22, fontWeight: '900', letterSpacing: -0.5, marginTop: 5 },
  subhead: { color: colors.muted, fontSize: 12, lineHeight: 17, marginTop: 7 },
  statsRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', rowGap: 10, marginTop: 12, paddingTop: 9, borderTopWidth: 1, borderTopColor: '#29435F' },
  stat: { flexGrow: 1, flexBasis: '45%', minWidth: '45%', alignItems: 'center', paddingVertical: 4 },
  statValue: { color: colors.white, fontSize: 15, fontWeight: '900' },
  statLabel: { color: colors.muted, fontSize: 8, fontWeight: '800', letterSpacing: 1, marginTop: 5 },
  rankBlock: { width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 5 },
  rankMetric: { width: 52, color: colors.gold, fontSize: 10, fontWeight: '900', letterSpacing: 0.8 },
  rankCell: { flex: 1, alignItems: 'center', paddingVertical: 2 },
  rankValue: { color: colors.white, fontSize: 15, fontWeight: '900' },
  statDivider: { width: 1, height: 28, backgroundColor: '#29435F' },
  sectionHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  sectionTitle: { color: colors.white, fontSize: 13, fontWeight: '900', letterSpacing: 0.7 },
  sectionMeta: { color: colors.iceBlue, fontSize: 9, fontWeight: '900', letterSpacing: 1 },
  modeGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 7 },
  modeCard: { width: '48.3%', minHeight: 122, backgroundColor: colors.surface, borderRadius: 14, borderWidth: 1, borderColor: '#25415F', padding: 10 },
  modeCardPressed: { opacity: 0.78, borderColor: colors.iceBlue },
  modeTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  modeNumber: { color: colors.iceBlue, fontSize: 11, fontWeight: '900' },
  modeTag: { color: colors.muted, fontSize: 7, fontWeight: '800', letterSpacing: 0.6 },
  modeTitle: { color: colors.white, fontSize: 13, fontWeight: '900', marginTop: 9 },
  modeDetail: { color: colors.muted, fontSize: 9, lineHeight: 13, marginTop: 4, minHeight: 26 },
  modeFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 1, borderTopColor: '#2B4562', marginTop: 8, paddingTop: 7 },
  playLabel: { color: colors.iceBlue, fontSize: 8, fontWeight: '900', letterSpacing: 1 },
  arrow: { color: colors.white, fontSize: 16, fontWeight: '800' },
  dailyCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#182F4A', borderWidth: 1, borderColor: '#725B2B', borderRadius: 15, padding: 10, marginTop: 10 },
  dailyBadge: { width: 36, height: 36, borderRadius: 11, backgroundColor: '#3B3425', alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  dailyBadgeText: { color: colors.gold, fontSize: 9, fontWeight: '900' },
  dailyCopy: { flex: 1 },
  dailyTitle: { color: colors.gold, fontSize: 12, fontWeight: '900', letterSpacing: 0.7 },
  dailyText: { color: colors.muted, fontSize: 10, lineHeight: 15, marginTop: 4 },
  dailyArrow: { color: colors.gold, fontSize: 22, fontWeight: '700', marginLeft: 8 },
  inventoryHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4, marginBottom: 8 },
  inventoryRow: { flexDirection: 'row', gap: 9, marginBottom: 13 },
  inventoryCard: { flex: 1, minHeight: 65, borderRadius: 13, paddingHorizontal: 13, paddingVertical: 9, backgroundColor: colors.surface, borderWidth: 1, borderColor: '#294968', flexDirection: 'row', alignItems: 'center', gap: 11 },
  inventoryIcon: { color: colors.gold, fontSize: 24, fontWeight: '900' },
  inventoryValue: { color: colors.white, fontSize: 17, fontWeight: '900' },
  inventoryLabel: { color: colors.muted, fontSize: 8, fontWeight: '900', letterSpacing: 0.8, marginTop: 2 },
  factCard: { backgroundColor: '#102746', borderRadius: 16, borderWidth: 1, borderColor: '#294968', padding: 14, marginTop: 10 },
  factEyebrow: { color: colors.gold, fontSize: 9, fontWeight: '900', letterSpacing: 1.2 },
  factTitle: { color: colors.white, fontSize: 14, lineHeight: 19, fontWeight: '900', marginTop: 8 },
  factDescription: { color: colors.muted, fontSize: 11, lineHeight: 16, marginTop: 6 },
  factSource: { color: colors.iceBlue, fontSize: 9, fontWeight: '900', letterSpacing: 0.6, marginTop: 10 },
  challengeTrack: { height: 5, borderRadius: 4, backgroundColor: '#203A56', marginTop: 8, overflow: 'hidden' },
  challengeFill: { height: 5, borderRadius: 4, backgroundColor: colors.gold },
  challengeRewardBlock: { alignItems: 'flex-end', marginLeft: 8, minWidth: 42 },
  challengeStatus: { color: colors.iceBlue, fontSize: 9, fontWeight: '900', marginTop: 5 },
  challengePanel: { backgroundColor: '#102746', borderRadius: 20, borderWidth: 1, borderColor: '#294968', padding: 17, minHeight: 280 },
  challengeBack: { alignSelf: 'flex-start', paddingVertical: 8, paddingHorizontal: 10, borderRadius: 9, backgroundColor: '#1A3553', marginBottom: 13 },
  challengeBackText: { color: colors.iceBlue, fontSize: 9, fontWeight: '900', letterSpacing: 0.7 },
  challengeEyebrow: { color: colors.gold, fontSize: 10, fontWeight: '900', letterSpacing: 1.5 },
  challengeTitle: { color: colors.white, fontSize: 20, lineHeight: 25, fontWeight: '900', marginTop: 9 },
  challengeDescription: { color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 7, marginBottom: 15 },
  challengeItem: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 13, backgroundColor: colors.surface, borderWidth: 1, borderColor: '#294968', marginTop: 8 },
  challengeItemCompleted: { opacity: 0.72, borderColor: colors.gold },
  challengeIcon: { fontSize: 22, marginRight: 11 },
  challengeCopy: { flex: 1 },
  challengeItemTitle: { color: colors.white, fontSize: 12, fontWeight: '900' },
  challengeItemDetail: { color: colors.muted, fontSize: 10, lineHeight: 14, marginTop: 4 },
  challengeReward: { color: colors.gold, fontSize: 11, fontWeight: '900', marginLeft: 8 },
  challengeProgressText: { color: colors.muted, fontSize: 8, fontWeight: '700', marginTop: 4 },
  challengeSelect: { color: colors.iceBlue, fontSize: 7, fontWeight: '900', marginTop: 5, letterSpacing: 0.5 },
  challengeNote: { color: colors.iceBlue, fontSize: 10, fontWeight: '700', marginTop: 15, textAlign: 'center' },
  tabBar: { flexDirection: 'row', backgroundColor: '#081426', borderTopWidth: 1, borderTopColor: '#29415D', paddingTop: 8, paddingBottom: 7 },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2, minHeight: 48 },
  tabIcon: { color: colors.muted, fontSize: 19, fontWeight: '800' },
  tabLabel: { color: colors.muted, fontSize: 8, fontWeight: '900', letterSpacing: 0.6 },
  tabActive: { color: colors.gold },
  footer: { alignItems: 'center', marginTop: 10 },
  footerText: { color: colors.iceBlue, fontSize: 9, fontWeight: '900', letterSpacing: 1.5 },
  version: { color: '#7186A1', fontSize: 8, fontWeight: '700', letterSpacing: 1, marginTop: 7 },
});
