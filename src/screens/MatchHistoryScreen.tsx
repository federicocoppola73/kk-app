import React, { useEffect, useState } from 'react';
import { Pressable, SafeAreaView, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import type { User } from 'firebase/auth';
import { collection, onSnapshot, orderBy, query, Timestamp } from 'firebase/firestore';
import { colors } from '../theme/colors';
import type { SupportedLocale } from '../i18n/locales';
import { db } from '../services/firebase';

type Props = { locale: SupportedLocale; authUser: User; onBack: () => void };
type MatchResult = {
  id: string; mode: string; points: number; correctAnswers: number;
  totalQuestions: number; completedAt: Date | null;
};

const MODE_LABELS: Record<string, Record<SupportedLocale, string>> = {
  player: { it:'Giocatore', en:'Player', es:'Jugador', fr:'Joueur', de:'Spieler' },
  club: { it:'Club', en:'Club', es:'Club', fr:'Club', de:'Verein' },
  career: { it:'Carriera', en:'Career Path', es:'Trayectoria', fr:'Parcours', de:'Karriereweg' },
  stadium: { it:'Stadio', en:'Stadium', es:'Estadio', fr:'Stade', de:'Stadion' },
  coach: { it:'Allenatore', en:'Coach Path', es:'Entrenador', fr:'Entraîneur', de:'Trainer' },
  competition: { it:'Cup ID', en:'Cup ID', es:'Cup ID', fr:'Cup ID', de:'Cup ID' },
  'chrono-player': { it:'Chrono Calciatori', en:'Chrono Players', es:'Chrono Jugadores', fr:'Chrono Joueurs', de:'Chrono Spieler' },
  'chrono-venue': { it:'Chrono Club & Stadi', en:'Chrono Clubs & Stadiums', es:'Chrono Clubes y Estadios', fr:'Chrono Clubs et Stades', de:'Chrono Vereine & Stadien' },
};

export default function MatchHistoryScreen({ locale, authUser, onBack }: Props) {
  const labels = ({
    it:{ back:'INDIETRO',title:'CRONOLOGIA PARTITE',loading:'Caricamento cronologia…',error:'Impossibile caricare la cronologia. Riprova più tardi.',empty:'Non hai ancora completato partite.',correct:'corrette',unverified:'NON VERIFICATO',points:'pt',footer:'CONOSCI IL GIOCO. DOMINA IL GIOCO.' },
    en:{ back:'BACK',title:'MATCH HISTORY',loading:'Loading match history…',error:'Unable to load match history. Please try again later.',empty:'You have not completed any matches yet.',correct:'correct',unverified:'UNVERIFIED',points:'pts',footer:'KNOW THE GAME. OWN THE GAME.' },
    es:{ back:'VOLVER',title:'HISTORIAL DE PARTIDAS',loading:'Cargando historial…',error:'No se pudo cargar el historial. Inténtalo más tarde.',empty:'Todavía no has completado ninguna partida.',correct:'correctas',unverified:'NO VERIFICADO',points:'pts',footer:'CONOCE EL JUEGO. DOMINA EL JUEGO.' },
    fr:{ back:'RETOUR',title:'HISTORIQUE DES MATCHS',loading:'Chargement de l’historique…',error:'Impossible de charger l’historique. Réessayez plus tard.',empty:'Vous n’avez pas encore terminé de match.',correct:'correctes',unverified:'NON VÉRIFIÉ',points:'pts',footer:'CONNAISSEZ LE JEU. DOMINEZ LE JEU.' },
    de:{ back:'ZURÜCK',title:'SPIELVERLAUF',loading:'Spielverlauf wird geladen…',error:'Spielverlauf konnte nicht geladen werden. Bitte später erneut versuchen.',empty:'Du hast noch keine Spiele abgeschlossen.',correct:'richtig',unverified:'NICHT VERIFIZIERT',points:'Pkt.',footer:'KENNE DAS SPIEL. BEHERRSCHE DAS SPIEL.' }
  } as const)[locale];
  const [results, setResults] = useState<MatchResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    setLoading(true);
    setError(false);
    const resultsQuery = query(
      collection(db, 'users', authUser.uid, 'results'),
      orderBy('completedAt', 'desc'),
    );
    return onSnapshot(resultsQuery, (snapshot) => {
      setResults(snapshot.docs.map((item) => {
        const data = item.data();
        return {
          id: item.id,
          mode: typeof data.mode === 'string' ? data.mode : 'unknown',
          points: typeof data.points === 'number' ? data.points : 0,
          correctAnswers: typeof data.correctAnswers === 'number' ? data.correctAnswers : 0,
          totalQuestions: typeof data.totalQuestions === 'number' ? data.totalQuestions : 10,
          completedAt: data.completedAt instanceof Timestamp ? data.completedAt.toDate() : null,
        };
      }));
      setLoading(false);
      setError(false);
    }, (snapshotError) => {
      console.warn('Unable to load full match history from Firestore:', snapshotError);
      setLoading(false);
      setError(true);
    });
  }, [authUser.uid]);

  const modeName = (mode: string) => MODE_LABELS[mode]?.[locale] ?? mode;

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" />
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <Pressable onPress={onBack} style={styles.back}>
          <Text style={styles.backText}>‹  {labels.back}</Text>
        </Pressable>
        <Text style={styles.eyebrow}>KIT & KICK</Text>
        <Text style={styles.title}>{labels.title}</Text>
        {loading ? <View style={styles.infoCard}><Text style={styles.infoText}>{labels.loading}</Text></View>
          : error ? <View style={styles.infoCard}><Text style={styles.infoText}>{labels.error}</Text></View>
          : results.length === 0 ? <View style={styles.infoCard}><Text style={styles.infoText}>{labels.empty}</Text></View>
          : results.map((result) => (
            <View key={result.id} style={styles.matchCard}>
              <View style={styles.matchTop}>
                <Text style={styles.matchMode}>{modeName(result.mode)}</Text>
                <Text style={styles.matchPoints}>{result.points} {labels.points}</Text>
              </View>
              <Text style={styles.matchMeta}>
                {result.correctAnswers}/{result.totalQuestions} {labels.correct}
                {result.completedAt ? `  ·  ${result.completedAt.toLocaleDateString(locale === 'en' ? 'en-GB' : locale)}` : ''}
              </Text>
              <Text style={styles.verification}>{labels.unverified}</Text>
            </View>
          ))}
        <Text style={styles.footer}>{labels.footer}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.midnightNavy },
  container: { flexGrow: 1, padding: 22, paddingTop: (StatusBar.currentHeight ?? 0) + 12, paddingBottom: 56 },
  back: { alignSelf: 'flex-start', paddingVertical: 8, marginBottom: 24 },
  backText: { color: colors.iceBlue, fontSize: 14, fontWeight: '800' },
  eyebrow: { color: colors.iceBlue, fontSize: 10, fontWeight: '900', letterSpacing: 2 },
  title: { color: colors.white, fontSize: 26, fontWeight: '900', marginTop: 6, marginBottom: 22 },
  infoCard: { padding: 15, borderRadius: 14, backgroundColor: '#102746', borderWidth: 1, borderColor: '#294968' },
  infoText: { color: colors.white, fontSize: 12, lineHeight: 18 },
  matchCard: { padding: 14, borderRadius: 14, backgroundColor: '#102746', borderWidth: 1, borderColor: '#294968', marginBottom: 9 },
  matchTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  matchMode: { color: colors.white, fontSize: 13, fontWeight: '900' },
  matchPoints: { color: colors.gold, fontSize: 14, fontWeight: '900' },
  matchMeta: { color: colors.muted, fontSize: 11, marginTop: 7 },
  verification: { color: colors.iceBlue, fontSize: 9, fontWeight: '900', letterSpacing: 0.8, marginTop: 8 },
  footer: { color: colors.iceBlue, fontSize: 9, fontWeight: '900', letterSpacing: 1.2, textAlign: 'center', marginTop: 8, paddingTop: 20 },
});
