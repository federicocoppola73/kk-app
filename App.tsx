import React, { useEffect, useRef, useState } from 'react';
import { BackHandler, Image, StatusBar, StyleSheet, Text, View } from 'react-native';
import LevelUpCelebration, { useLevelCelebration } from './src/components/kk/LevelUpCelebration';
import { setTabBadge } from './src/services/tabBadges';
import { prepareFacts } from './src/services/factsData';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { collection, doc, getCountFromServer, getDoc, onSnapshot, orderBy, query, where } from 'firebase/firestore';
import { useFonts } from 'expo-font';
import { SafeAreaProvider } from 'react-native-safe-area-context';
// Import each weight from its own folder so only these fonts are bundled.
import { BarlowSemiCondensed_600SemiBold } from '@expo-google-fonts/barlow-semi-condensed/600SemiBold';
import { BarlowSemiCondensed_600SemiBold_Italic } from '@expo-google-fonts/barlow-semi-condensed/600SemiBold_Italic';
import { BarlowSemiCondensed_700Bold } from '@expo-google-fonts/barlow-semi-condensed/700Bold';
import { BarlowSemiCondensed_700Bold_Italic } from '@expo-google-fonts/barlow-semi-condensed/700Bold_Italic';
import { BarlowSemiCondensed_800ExtraBold } from '@expo-google-fonts/barlow-semi-condensed/800ExtraBold';
import { BarlowSemiCondensed_800ExtraBold_Italic } from '@expo-google-fonts/barlow-semi-condensed/800ExtraBold_Italic';
import { BarlowCondensed_700Bold } from '@expo-google-fonts/barlow-condensed/700Bold';
import { BarlowCondensed_800ExtraBold } from '@expo-google-fonts/barlow-condensed/800ExtraBold';
import { BarlowCondensed_800ExtraBold_Italic } from '@expo-google-fonts/barlow-condensed/800ExtraBold_Italic';
import { BarlowCondensed_900Black_Italic } from '@expo-google-fonts/barlow-condensed/900Black_Italic';
import { getLocales } from 'expo-localization';
import AsyncStorage from '@react-native-async-storage/async-storage';
import appConfig from './app.json';
import { auth, db } from './src/services/firebase';
import { isSocialProfilePending } from './src/services/auth';
import { ensureUserProfile, normalizeNickname, type UserProfile } from './src/services/userProfile';
import HomeScreen from './src/screens/HomeScreen';
import TournamentScreen from './src/screens/TournamentScreen';
import DuelScreen from './src/screens/DuelScreen';
import * as Notifications from 'expo-notifications';
import { duelFromNotification, registerForDuelNotifications } from './src/services/pushNotifications';
import { duelBucket, subscribeMyDuels, type DuelRun } from './src/services/duels';
import ChallengesScreen from './src/screens/ChallengesScreen';
import PlayScreen from './src/screens/PlayScreen';
import type { TabKey } from './src/components/kk/TabBar';
import { subscribeHintInventory, type HintInventory } from './src/services/quizHints';
import type { Mission, QuizMode } from './src/data/challenges';
import { buildDailyChallenge, pickDailyTemplate, pickWeeklyMissions } from './src/data/challengeCatalog';
import { claimBonus, subscribeClaimedBonuses } from './src/services/bonuses';
import AuthScreen from './src/screens/AuthScreen';
import QuizScreen from './src/screens/QuizScreen';
import ClubQuizScreen from './src/screens/ClubQuizScreen';
import StadiumQuizScreen from './src/screens/StadiumQuizScreen';
import CareerQuizScreen from './src/screens/CareerQuizScreen';
import CoachQuizScreen from './src/screens/CoachQuizScreen';
import CompetitionQuizScreen from './src/screens/CompetitionQuizScreen';
import type { PlayMode } from './src/screens/PlayScreen';
import ChronoQuizScreen from './src/screens/ChronoQuizScreen';
import type { ChronoMode } from './src/utils/chronology';
import SettingsScreen from './src/screens/SettingsScreen';
import { flushPendingReports } from './src/services/reports';
import ProfileScreen from './src/screens/ProfileScreen';
import MatchHistoryScreen from './src/screens/MatchHistoryScreen';
import StatisticsScreen from './src/screens/StatisticsScreen';
import { EMPTY_WEEKLY_STATS, subscribeWeeklyStats, type WeeklyStats } from './src/services/weeklyProgress';
import LeaderboardScreen from './src/screens/LeaderboardScreen';
import { resolveLocale, type SupportedLocale } from './src/i18n/locales';
import { dailyBonusId, todayKey, weekKey, weeklyBonusId } from './src/services/dailyChallenge';
import { claimDailyReward, type DailyRewardResult } from './src/services/dailyRewards';
import DailyRewardModal from './src/components/DailyRewardModal';
import CardModal from './src/components/kk/CardModal';
import CollectionsScreen from './src/screens/CollectionsScreen';
import BadgesScreen from './src/screens/BadgesScreen';
import BadgeModal from './src/components/kk/BadgeModal';
import { checkBadges } from './src/services/badges';
import type { BadgeUnlock } from './src/data/badges';
import { claimDailyCard, type CardDrop } from './src/services/collections';
import { collectionsCopy } from './src/i18n/collectionsCopy';
import { prepareFootballData } from './src/services/footballData';
import { prepareSeenItems } from './src/services/seenItems';
import MissionRewardModal, { type MissionReward } from './src/components/kk/MissionRewardModal';
import UpdateRequiredModal from './src/components/kk/UpdateRequiredModal';
import { checkUpdateRequired, type UpdateRequired } from './src/services/updateCheck';
import { initSound, playSound, setMusicWanted } from './src/services/sound';

const LANGUAGE_KEY = '@kit-and-kick/language';

type Screen = 'splash' | 'gate' | 'home' | 'challenges' | 'play' | 'playerQuiz' | 'clubQuiz' | 'stadiumQuiz' | 'careerQuiz' | 'coachQuiz' | 'competitionQuiz' | 'chronoQuiz' | 'settings' | 'profile' | 'matchHistory' | 'statistics' | 'leaderboard' | 'tournament' | 'duels' | 'collections' | 'badges';
// Schermate in cui la musica NON suona: solo i quiz. Ovunque altrove (caricamento, accesso, home, Gioca, Sfide, tornei, duelli, classifiche, profilo, impostazioni…) suona.
const QUIZ_SCREENS: Screen[] = ['playerQuiz', 'clubQuiz', 'stadiumQuiz', 'careerQuiz', 'coachQuiz', 'competitionQuiz', 'chronoQuiz'];

export default function App() {
  return (
    <SafeAreaProvider>
      <AppContent />
    </SafeAreaProvider>
  );
}

function AppContent() {
  const [fontsLoaded] = useFonts({
    BarlowSemiCondensed_600SemiBold, BarlowSemiCondensed_600SemiBold_Italic, BarlowSemiCondensed_700Bold, BarlowSemiCondensed_700Bold_Italic,
    BarlowSemiCondensed_800ExtraBold, BarlowSemiCondensed_800ExtraBold_Italic,
    BarlowCondensed_700Bold, BarlowCondensed_800ExtraBold, BarlowCondensed_800ExtraBold_Italic, BarlowCondensed_900Black_Italic,
  });
  useEffect(() => { prepareFacts(); }, []);   // fatti del giorno: carica quelli sul telefono e scarica i nuovi
  const [hints, setHints] = useState<HintInventory>({ fiftyFifty: 0, revealAnswer: 0 });
  const [screen, setScreen] = useState<Screen>('splash');
  const [chronoMode, setChronoMode] = useState<ChronoMode>('player');
  const [locale, setLocale] = useState<SupportedLocale | null>(null);
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [updateRequired, setUpdateRequired] = useState<UpdateRequired | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [dailyReward, setDailyReward] = useState<DailyRewardResult | null>(null);
  const levelCelebration = useLevelCelebration(authUser?.uid, userProfile?.xp);
  const [cardDrop, setCardDrop] = useState<CardDrop | null>(null);
  const [dailyClaimAttemptedUid, setDailyClaimAttemptedUid] = useState<string | null>(null);
  const [globalRank, setGlobalRank] = useState<number | null>(null);
  const [nationalRank, setNationalRank] = useState<number | null>(null);
  const [globalPointsRank, setGlobalPointsRank] = useState<number | null>(null);
  const [nationalPointsRank, setNationalPointsRank] = useState<number | null>(null);
  const [weeklyStats, setWeeklyStats] = useState<WeeklyStats>(EMPTY_WEEKLY_STATS);
  const [claimedBonusIds, setClaimedBonusIds] = useState<string[] | null>(null);
  const [dailyRun, setDailyRun] = useState(false);
  const [duelRun, setDuelRun] = useState<DuelRun | null>(null);
  const [duelBadge, setDuelBadge] = useState(0);
  const [missionRewards, setMissionRewards] = useState<MissionReward[]>([]);
  const [badgeQueue, setBadgeQueue] = useState<BadgeUnlock[]>([]);
  const [leaderboardFrom, setLeaderboardFrom] = useState<'profile' | 'challenges'>('profile');
  const [leaderboardScope, setLeaderboardScope] = useState<'global' | 'national'>('global');
  const [leaderboardMetric, setLeaderboardMetric] = useState<'xp' | 'points'>('xp');

  // Database dei giocatori (Wikidata): si aggiorna in silenzio all'avvio e si carica in memoria, senza bloccare niente.
  useEffect(() => { prepareFootballData(); prepareSeenItems(); }, []);

  // Versione troppo vecchia: finestra che non si chiude, con il collegamento allo store (senza rete non blocca nessuno).
  useEffect(() => { void checkUpdateRequired(appConfig.expo.version).then(setUpdateRequired); }, []);

  useEffect(() => {
    void flushPendingReports().catch((error) => console.warn('Unable to retry pending reports:', error));
  }, []);

  useEffect(() => {
    const splashTimer = setTimeout(() => {
      setScreen(auth.currentUser ? 'home' : 'gate');
    }, 5000);
    return () => clearTimeout(splashTimer);
  }, []);

  useEffect(() => {
    let firstEvent = true;
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      // Avvio a freddo con un account Google/Apple rimasto senza profilo (app chiusa prima di scegliere il nickname): si riparte dall'accesso.
      if (firstEvent && user && !user.isAnonymous && !user.displayName) {
        void getDoc(doc(db, 'users', user.uid)).then((snapshot) => { if (!snapshot.exists()) return signOut(auth); }).catch(() => undefined);
      }
      firstEvent = false;
      setAuthUser(user);
      setAuthReady(true);
      setScreen((current) => {
        if (current === 'splash') return current;
        // Uscita o cancellazione account da qualsiasi schermata: si riparte sempre dall'accesso (altrimenti un nuovo account Google/Apple salta la scelta del nickname).
        if (!user && current !== 'gate') return 'gate';
        return current;
      });
    }, () => {
      setAuthReady(true);
      setAuthUser(null);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (screen === 'home') {
        return false;
      }

      // Quiz screens own their exit confirmation and handle this event first.
      if (screen === 'playerQuiz' || screen === 'clubQuiz' || screen === 'stadiumQuiz' || screen === 'careerQuiz' || screen === 'coachQuiz' || screen === 'competitionQuiz' || screen === 'chronoQuiz') {
        return false;
      }

      if (screen === 'leaderboard') { setScreen(leaderboardFrom); return true; }
      if (screen === 'collections' || screen === 'badges') { setScreen('profile'); return true; }
      if (screen === 'tournament' || screen === 'duels') { setScreen('challenges'); return true; }
      if (screen === 'challenges' || screen === 'play') { setScreen('home'); return true; }

      if (screen === 'matchHistory' || screen === 'statistics') {
        setScreen('profile');
        return true;
      }

      if (screen === 'settings' || screen === 'profile') {
        setScreen('home');
        return true;
      }

      // Keep the system back button from closing the app on splash/auth screens.
      return true;
    });

    return () => subscription.remove();
  }, [screen, leaderboardFrom]);

  useEffect(() => {
    if (!authUser) {
      setUserProfile(null);
      return;
    }

    // Initialize/synchronize every signed-in profile, including accounts created before the leaderboard existed.
    const shouldInitializeProfile = Boolean(authUser.displayName) && !isSocialProfilePending();
    const profileRef = doc(db, 'users', authUser.uid);
    const unsubscribe = onSnapshot(profileRef, (snapshot) => {
      if (!snapshot.exists()) {
        setUserProfile(null);
        return;
      }
      const data = snapshot.data();
      setUserProfile({
        nickname: typeof data.nickname === 'string' ? data.nickname : (authUser.displayName ?? 'Player'),
        nicknameKey: typeof data.nicknameKey === 'string' ? data.nicknameKey : normalizeNickname(typeof data.nickname === 'string' ? data.nickname : (authUser.displayName ?? 'Player')),
        countryCode: typeof data.countryCode === 'string' ? data.countryCode : null,
        xp: typeof data.xp === 'number' ? data.xp : 0,
        points: typeof data.points === 'number' ? data.points : 0,
        level: typeof data.level === 'number' ? data.level : 1,
      });
    }, (error) => {
      console.warn('Unable to load user profile from Firestore:', error);
      setUserProfile(null);
    });

    if (shouldInitializeProfile) {
      void ensureUserProfile(authUser).catch((error) => {
        console.warn('Unable to initialize user profile in Firestore:', error);
      });
    }

    return unsubscribe;
  }, [authUser]);

  // Number of duels waiting for the player's answer (badge on the Challenges screen).
  useEffect(() => {
    if (!authUser) { setDuelBadge(0); return; }
    const uid = authUser.uid;
    return subscribeMyDuels(uid, (duels) => {
      const now = Date.now();
      setDuelBadge(duels.filter((duel) => duelBucket(duel, uid, now) === 'toPlay').length);
    }, () => setDuelBadge(0));
  }, [authUser?.uid]);

  // The same counter is shown in red on the trophy of the tab bar, on every screen.
  useEffect(() => { setTabBadge('challenges', duelBadge); }, [duelBadge]);

  // Audio: le impostazioni si leggono subito; la musica suona in ogni schermata tranne i quiz (dissolvenza in entrata e in uscita).
  useEffect(() => { void initSound(); }, []);
  useEffect(() => { setMusicWanted(!QUIZ_SCREENS.includes(screen)); }, [screen]);
  // Figurina del giorno: il suono parte quando compare la finestra (dopo il premio giornaliero, se c'e').
  useEffect(() => { if (!dailyReward && cardDrop) playSound('card'); }, [dailyReward, cardDrop]);

  useEffect(() => {
    if (!authUser) {
      setDailyReward(null);
      setCardDrop(null);
      setDailyClaimAttemptedUid(null);
      return;
    }
    if (!userProfile || dailyClaimAttemptedUid === authUser.uid) return;

    setDailyClaimAttemptedUid(authUser.uid);
    void claimDailyReward()
      .then((reward) => { if (reward) setDailyReward(reward); })
      .then(() => claimDailyCard(authUser.uid))
      .then((drop) => { if (drop) setCardDrop(drop); })
      .catch((error) => console.warn('Unable to claim daily reward or card:', error));
  }, [authUser?.uid, userProfile, dailyClaimAttemptedUid]);

  useEffect(() => {
    if (!authUser || !userProfile) { setGlobalRank(null); return; }
    let active = true;
    void (async () => {
      try {
        const higherXp = query(collection(db, 'leaderboard'), where('xp', '>', userProfile.xp), orderBy('xp', 'desc'));
        const count = await getCountFromServer(higherXp);
        if (active) setGlobalRank(count.data().count + 1);
      } catch (error) {
        console.warn('Unable to calculate global rank:', error);
        if (active) setGlobalRank(null);
      }
    })();
    return () => { active = false; };
  }, [authUser?.uid, userProfile?.xp]);

  useEffect(() => {
    if (!authUser || !userProfile?.countryCode) { setNationalRank(null); return; }
    let active = true;
    void (async () => {
      try {
        const higherXpInCountry = query(
          collection(db, 'leaderboard'),
          where('countryCode', '==', userProfile.countryCode),
          where('xp', '>', userProfile.xp),
          orderBy('xp', 'desc'),
        );
        const count = await getCountFromServer(higherXpInCountry);
        if (active) setNationalRank(count.data().count + 1);
      } catch (error) {
        console.warn('Unable to calculate national rank:', error);
        if (active) setNationalRank(null);
      }
    })();
    return () => { active = false; };
  }, [authUser?.uid, userProfile?.xp, userProfile?.countryCode]);

  useEffect(() => {
    if (!authUser || !userProfile) { setGlobalPointsRank(null); return; }
    let active = true;
    const higherPoints = query(collection(db, 'leaderboard'), where('points', '>', userProfile.points), orderBy('points', 'desc'));
    void getCountFromServer(higherPoints).then(result => {
      if (active) setGlobalPointsRank(result.data().count + 1);
    }).catch(error => {
      console.warn('Unable to calculate global points rank:', error);
      if (active) setGlobalPointsRank(null);
    });
    return () => { active = false; };
  }, [authUser?.uid, userProfile?.points]);

  useEffect(() => {
    if (!authUser || !userProfile?.countryCode) { setNationalPointsRank(null); return; }
    let active = true;
    const higherPointsInCountry = query(
      collection(db, 'leaderboard'),
      where('countryCode', '==', userProfile.countryCode),
      where('points', '>', userProfile.points),
      orderBy('points', 'desc'),
    );
    void getCountFromServer(higherPointsInCountry).then(result => {
      if (active) setNationalPointsRank(result.data().count + 1);
    }).catch(error => {
      console.warn('Unable to calculate national points rank:', error);
      if (active) setNationalPointsRank(null);
    });
    return () => { active = false; };
  }, [authUser?.uid, userProfile?.points, userProfile?.countryCode]);

  useEffect(() => {
    if (!authUser) { setWeeklyStats(EMPTY_WEEKLY_STATS); return; }
    return subscribeWeeklyStats(authUser.uid, setWeeklyStats, (error) => console.warn('Unable to load weekly progress:', error));
  }, [authUser?.uid]);

  useEffect(() => {
    if (!authUser) { setHints({ fiftyFifty: 0, revealAnswer: 0 }); return; }
    return subscribeHintInventory(setHints, (error) => console.warn('Unable to load hint inventory:', error));
  }, [authUser?.uid]);

  useEffect(() => {
    AsyncStorage.getItem(LANGUAGE_KEY)
      .then((saved) => {
        if (saved === 'auto' || saved === null) setLocale(null);
        else setLocale(resolveLocale(saved));
      })
      .catch(() => setLocale(null))
      .finally(() => setSettingsLoaded(true));
  }, []);

  const changeLocale = async (nextLocale: SupportedLocale | null) => {
    setLocale(nextLocale);
    try {
      await AsyncStorage.setItem(LANGUAGE_KEY, nextLocale ?? 'auto');
    } catch {
      // The selected language remains active for this session if storage is unavailable.
    }
  };

  const activeLocale = locale ?? resolveLocale(getLocales()[0]?.languageCode);

  // Notifiche dei duelli: chi ha gia' dato il permesso si registra (il token puo' cambiare); un tocco sulla notifica apre i Duelli.
  const lastNotification = Notifications.useLastNotificationResponse();
  const handledNotification = useRef<string | null>(null);
  useEffect(() => {
    if (authUser && !authUser.isAnonymous) void registerForDuelNotifications(authUser.uid, activeLocale, false);
  }, [authUser?.uid, authUser?.isAnonymous, activeLocale]);
  useEffect(() => {
    if (!lastNotification || duelFromNotification(lastNotification) === null) return;
    const id = lastNotification.notification.request.identifier;
    if (handledNotification.current === id || !authUser || authUser.isAnonymous || screen === 'splash' || screen === 'gate') return;
    handledNotification.current = id;
    setDuelRun(null);
    setScreen('duels');
  }, [lastNotification, authUser, screen]);
  const quizScreens: Record<QuizMode, Screen> = { player: 'playerQuiz', club: 'clubQuiz', stadium: 'stadiumQuiz', career: 'careerQuiz', coach: 'coachQuiz', competition: 'competitionQuiz' };
  const startMode = (mode: PlayMode) => {
    setDailyRun(false); setDuelRun(null);
    if (mode === 'chrono-player' || mode === 'chrono-venue') { setChronoMode(mode === 'chrono-player' ? 'player' : 'venue'); setScreen('chronoQuiz'); return; }
    setScreen(quizScreens[mode]);
  };
  const startDuel = (run: DuelRun) => { setDailyRun(false); setDuelRun(run); setScreen(quizScreens[run.mode]); };
  const quizScreenNames: Record<string, true> = { playerQuiz: true, clubQuiz: true, stadiumQuiz: true, careerQuiz: true, coachQuiz: true, competitionQuiz: true, chronoQuiz: true };
  // Badge: si controllano i traguardi dopo ogni cambio di XP/punti (fine round), dopo il premio giornaliero e a ogni cambio schermata, mai durante un quiz.
  useEffect(() => {
    if (!authUser || !userProfile || dailyClaimAttemptedUid !== authUser.uid || screen in quizScreenNames) return;
    void checkBadges(authUser.uid)
      .then((ids) => { if (ids.length > 0) setBadgeQueue((queue) => [...queue, ...ids]); })
      .catch((error) => console.warn('Unable to check badges:', error));
  }, [authUser?.uid, !!userProfile, userProfile?.xp, userProfile?.points, dailyClaimAttemptedUid, screen]);
  const leaveQuiz = () => { const wasDuel = duelRun !== null; setDailyRun(false); setDuelRun(null); setScreen(wasDuel ? 'duels' : 'home'); };
  const dailyTemplate = pickDailyTemplate(todayKey());
  const dailyDone = (claimedBonusIds ?? []).includes(dailyBonusId(todayKey()));
  const dailyChallenge = buildDailyChallenge(dailyTemplate, dailyDone);
  const currentWeek = weekKey();
  const weeklyMissions: Mission[] = pickWeeklyMissions(currentWeek).map((mission) => (mission.metric ? { ...mission, current: Math.min(mission.target, weeklyStats[mission.metric]) } : mission));
  const startDaily = () => {
    setDuelRun(null);
    if (dailyDone) return;
    setDailyRun(true);
    setScreen(quizScreens[dailyTemplate.mode]);
  };

  useEffect(() => {
    if (!authUser?.uid) { setClaimedBonusIds(null); return; }
    return subscribeClaimedBonuses(authUser.uid, setClaimedBonusIds, (error) => console.warn('Unable to load claimed bonuses:', error));
  }, [authUser?.uid]);

  // Weekly missions pay their XP automatically as soon as they are completed (once per mission and week).
  const claimingBonuses = useRef<Set<string>>(new Set());
  useEffect(() => {
    if (!authUser || !userProfile || claimedBonusIds === null) return;
    weeklyMissions.forEach((mission) => {
      if (mission.current < mission.target) return;
      const bonusId = weeklyBonusId(currentWeek, mission.id);
      if (claimedBonusIds.includes(bonusId) || claimingBonuses.current.has(bonusId)) return;
      claimingBonuses.current.add(bonusId);
      void claimBonus(authUser.uid, bonusId, 'weekly', mission.rewardXp)
        .then((outcome) => { if (outcome === 'claimed') setMissionRewards((queue) => [...queue, { title: mission.title, xp: mission.rewardXp }]); })
        .catch((error) => { console.warn('Unable to claim weekly mission bonus:', error); claimingBonuses.current.delete(bonusId); });
    });
  }, [authUser?.uid, !!userProfile, weeklyStats, claimedBonusIds, currentWeek]);
  const goTab = (tab: TabKey) => setScreen(tab);
  const openLeaderboard = (metric: 'xp' | 'points', scope: 'global' | 'national', from: 'profile' | 'challenges' = 'profile') => { setLeaderboardFrom(from); setLeaderboardMetric(metric); setLeaderboardScope(scope); setScreen('leaderboard'); };

  const renderScreen = (): React.ReactElement => {
  if (screen === 'splash' || !settingsLoaded || !authReady || !fontsLoaded) {
    return (
      <View style={styles.splash}>
        <StatusBar hidden />
        <Image source={require('./assets/brand/splash.png')} style={styles.splashImage} resizeMode="contain" accessibilityLabel="Kit & Kick" />
        <Text style={styles.version}>{({it:'VERSIONE',en:'VERSION',es:'VERSIÓN',fr:'VERSION',de:'VERSION'} as const)[activeLocale]} {appConfig.expo.version}</Text>
      </View>
    );
  }

  if (!authUser || screen === 'gate') {
    return <AuthScreen locale={activeLocale} onAuthenticated={() => setScreen('home')} />;
  }

  if (screen === 'leaderboard') return <LeaderboardScreen locale={activeLocale} uid={authUser.uid} xp={userProfile?.xp ?? 0} points={userProfile?.points ?? 0} countryCode={userProfile?.countryCode ?? null} initialScope={leaderboardScope} initialMetric={leaderboardMetric} onBack={() => setScreen(leaderboardFrom)} />;
  if (screen === 'matchHistory') {
    return <MatchHistoryScreen locale={activeLocale} authUser={authUser} onBack={() => setScreen('profile')} />;
  }
  if (screen === 'profile') {
    return <ProfileScreen locale={activeLocale} authUser={authUser} userProfile={userProfile} onBack={() => setScreen('home')} onTabPress={goTab} onViewAllHistory={() => setScreen('matchHistory')} onViewStatistics={() => setScreen('statistics')} onViewCollections={() => setScreen('collections')} onViewBadges={() => setScreen('badges')} rank={globalRank} nationalRank={nationalRank} pointsGlobalRank={globalPointsRank} pointsNationalRank={nationalPointsRank} onOpenLeaderboard={openLeaderboard} onSignOut={() => { void signOut(auth).catch((error) => console.warn('Unable to sign out:', error)); }} />;
  }
  if (screen === 'collections') {
    return <CollectionsScreen locale={activeLocale} uid={authUser.uid} onBack={() => setScreen('profile')} onTabPress={goTab} />;
  }
  if (screen === 'badges') {
    return <BadgesScreen locale={activeLocale} uid={authUser.uid} nickname={userProfile?.nickname ?? ''} onBack={() => setScreen('profile')} onTabPress={goTab} />;
  }
  if (screen === 'statistics') {
    return <StatisticsScreen locale={activeLocale} authUser={authUser} onBack={() => setScreen('profile')} />;
  }
  if (screen === 'settings') {
    return <SettingsScreen locale={activeLocale} nickname={userProfile?.nickname ?? authUser.displayName ?? 'Player'} authUser={authUser} selectedLocale={locale} onChangeLocale={changeLocale} onBack={() => setScreen('home')} />;
  }
  if (screen === 'chronoQuiz') return <ChronoQuizScreen key={chronoMode} mode={chronoMode} locale={activeLocale} onBack={() => setScreen('play')} />;
  if (screen === 'playerQuiz') {
    return <QuizScreen locale={activeLocale} daily={dailyRun ? dailyTemplate : null} duel={duelRun} onBack={leaveQuiz} />;
  }
  if (screen === 'competitionQuiz') {
    return <CompetitionQuizScreen locale={activeLocale} daily={dailyRun ? dailyTemplate : null} duel={duelRun} onBack={leaveQuiz} />;
  }
  if (screen === 'clubQuiz') {
    return <ClubQuizScreen locale={activeLocale} daily={dailyRun ? dailyTemplate : null} duel={duelRun} onBack={leaveQuiz} />;
  }
  if (screen === 'stadiumQuiz') {
    return <StadiumQuizScreen locale={activeLocale} daily={dailyRun ? dailyTemplate : null} duel={duelRun} onBack={leaveQuiz} />;
  }
  if (screen === 'careerQuiz') {
    return <CareerQuizScreen locale={activeLocale} daily={dailyRun ? dailyTemplate : null} duel={duelRun} onBack={leaveQuiz} />;
  }
  if (screen === 'coachQuiz') {
    return <CoachQuizScreen locale={activeLocale} daily={dailyRun ? dailyTemplate : null} duel={duelRun} onBack={leaveQuiz} />;
  }
  if (screen === 'duels') {
    return <DuelScreen locale={activeLocale} uid={authUser.uid} registered={!authUser.isAnonymous} onBack={() => setScreen('challenges')} onTabPress={goTab} onPlay={startDuel} />;
  }
  if (screen === 'tournament') {
    return <TournamentScreen locale={activeLocale} uid={authUser.uid} registered={!authUser.isAnonymous} onBack={() => setScreen('challenges')} onTabPress={goTab} />;
  }
  if (screen === 'challenges') {
    return <ChallengesScreen locale={activeLocale} dailyChallenge={dailyChallenge} dailyDone={dailyDone} missions={weeklyMissions} onPlayDaily={startDaily} onOpenTournament={() => setScreen('tournament')} onOpenDuels={() => setScreen('duels')} duelBadge={duelBadge} onOpenMission={(mission) => { if (mission.mode) startMode(mission.mode); else setScreen('play'); }} onBack={() => setScreen('home')} onOpenLeaderboard={() => openLeaderboard('xp', 'global', 'challenges')} onTabPress={goTab} />;
  }
  if (screen === 'play') {
    return <PlayScreen locale={activeLocale} hints={hints} onStartMode={startMode} onBack={() => setScreen('home')} onTabPress={goTab} />;
  }
  return (
    <>
      <HomeScreen locale={activeLocale} xp={userProfile?.xp ?? null} level={userProfile?.level ?? null} hints={hints} dailyChallenge={dailyChallenge} dailyDone={dailyDone} onPlayDaily={startDaily} onOpenSettings={() => setScreen('settings')} onTabPress={goTab} />
      {dailyReward ? <DailyRewardModal reward={dailyReward} locale={activeLocale} onClose={() => setDailyReward(null)} /> : null}
      {!dailyReward && cardDrop ? (() => {
        const c = collectionsCopy(activeLocale);
        const prize = cardDrop.prize;
        const prizeLine = prize ? [
          prize.fiftyFifty > 0 ? `+${prize.fiftyFifty} ${c.hint50}` : '',
          prize.revealAnswer > 0 ? `+${prize.revealAnswer} ${c.hintAnswer}` : '',
          prize.xp > 0 ? `+${prize.xp} XP` : '',
        ].filter(Boolean).join('  ·  ') : '';
        const title = prize ? (prize.kind === 'complete' ? c.prizeFull : c.prizeHalf) : cardDrop.duplicate ? `${c.duplicate} +${cardDrop.xpAwarded} XP` : c.newCard;
        const subtitle = `${c.albums[cardDrop.album.id]} ${cardDrop.owned}/${cardDrop.album.cards.length}`;
        return <CardModal card={cardDrop.card} locale={activeLocale} title={title} subtitle={prizeLine ? `${subtitle}\n${prizeLine}` : subtitle} closeLabel={c.close} onClose={() => setCardDrop(null)} />;
      })() : null}
    </>
  );
  };

  return (
    <>
      {renderScreen()}
      {updateRequired ? <UpdateRequiredModal locale={activeLocale} storeUrl={updateRequired.storeUrl} /> : null}
      {/* Mai insieme alla finestra del risultato del duello: su iPhone due finestre sovrapposte bloccano i tocchi. La ricompensa arriva appena si esce dal quiz. */}
      {badgeQueue.length > 0 && missionRewards.length === 0 && !dailyReward && !cardDrop && !(screen in quizScreenNames) ? <BadgeModal badgeId={badgeQueue[0].id} level={badgeQueue[0].level} locale={activeLocale} nickname={userProfile?.nickname ?? ''} isNew onClose={() => setBadgeQueue((queue) => queue.slice(1))} /> : null}
      {levelCelebration.celebration && missionRewards.length === 0 && badgeQueue.length === 0 && !dailyReward && !cardDrop && !(screen in quizScreenNames) ? <LevelUpCelebration celebration={levelCelebration.celebration} locale={activeLocale} onClose={levelCelebration.dismiss} /> : null}
      {missionRewards.length > 0 && !(screen in quizScreenNames) ? <MissionRewardModal reward={missionRewards[0]} locale={activeLocale} onClose={() => setMissionRewards((queue) => queue.slice(1))} /> : null}
    </>
  );
}

const styles = StyleSheet.create({
  splash: { flex: 1, backgroundColor: '#0B1830', alignItems: 'center', justifyContent: 'center' },
  splashImage: { width: '100%', height: '100%' },
  version: { position: 'absolute', bottom: 72, color: '#8DA8C5', fontSize: 11, fontWeight: '600', letterSpacing: 1.5 },
});
