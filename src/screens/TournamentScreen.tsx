import React, { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { kk, fonts, useS } from '../theme/kk';
import type { SupportedLocale } from '../i18n/locales';
import { kkCopy } from '../i18n/kkCopy';
import KKScreen from '../components/kk/KKScreen';
import { KCard } from '../components/kk/quiz';
import { KText, ScreenHeaderBack, Star } from '../components/kk/parts';
import type { TabKey } from '../components/kk/TabBar';
import { countAhead, getPeriod, nextWeekendStart, subscribeMyEntry, subscribeTournamentTop, TOURNAMENT_PRIZES_XP, type TournamentEntry, type TournamentKind } from '../services/tournaments';

type Props = { locale: SupportedLocale; uid: string; /** False for guest accounts: they can watch but are not ranked. */ registered: boolean; onBack: () => void; onTabPress: (tab: TabKey) => void };

const COPY = {
  it: {
    guestTitle: 'Registrati per partecipare', guestText: 'Gli account ospite possono vedere i tornei ma non entrare in classifica né vincere XP. Collega un’email al tuo profilo per giocare.', guestButton: 'VAI AL PROFILO', title: 'TORNEI', weekend: 'WEEKEND', week: 'SETTIMANA',
    weekendRule: 'Sabato e domenica contano tutti i punti che totalizzi. Gioca quanto vuoi.',
    weekRule: 'Da lunedì a domenica contano i tuoi 5 migliori round di ogni giorno.',
    endsIn: 'Termina tra', ended: 'Concluso', nextIn: 'Prossimo weekend tra', prizes: 'PREMI', prizeNote: 'I premi in XP verranno assegnati ai primi tre a fine torneo: arrivano presto.',
    you: 'LA TUA POSIZIONE', notPlayed: 'Non hai ancora giocato in questo torneo.', pts: 'pt', ranking: 'CLASSIFICA', empty: 'Ancora nessun punteggio: sii il primo!', loadError: 'Impossibile caricare la classifica.', rounds: 'round', d: 'g', h: 'h', m: 'min',
  },
  en: {
    guestTitle: 'Sign up to take part', guestText: 'Guest accounts can watch the tournaments but cannot be ranked or win XP. Link an email to your profile to play.', guestButton: 'GO TO PROFILE', title: 'TOURNAMENTS', weekend: 'WEEKEND', week: 'WEEK',
    weekendRule: 'On Saturday and Sunday every point you score counts. Play as much as you like.',
    weekRule: 'From Monday to Sunday your 5 best rounds of each day count.',
    endsIn: 'Ends in', ended: 'Finished', nextIn: 'Next weekend in', prizes: 'PRIZES', prizeNote: 'XP prizes will be awarded to the top three at the end: coming soon.',
    you: 'YOUR POSITION', notPlayed: 'You have not played in this tournament yet.', pts: 'pts', ranking: 'LEADERBOARD', empty: 'No scores yet: be the first!', loadError: 'Unable to load the leaderboard.', rounds: 'rounds', d: 'd', h: 'h', m: 'min',
  },
  es: {
    guestTitle: 'Regístrate para participar', guestText: 'Las cuentas de invitado pueden ver los torneos, pero no entrar en la clasificación ni ganar XP. Vincula un correo a tu perfil para jugar.', guestButton: 'IR AL PERFIL', title: 'TORNEOS', weekend: 'FIN DE SEMANA', week: 'SEMANA',
    weekendRule: 'Sábado y domingo cuentan todos los puntos que consigas. Juega cuanto quieras.',
    weekRule: 'De lunes a domingo cuentan tus 5 mejores rondas de cada día.',
    endsIn: 'Termina en', ended: 'Terminado', nextIn: 'Próximo fin de semana en', prizes: 'PREMIOS', prizeNote: 'Los premios en XP se darán a los tres primeros al final: próximamente.',
    you: 'TU POSICIÓN', notPlayed: 'Todavía no has jugado en este torneo.', pts: 'pts', ranking: 'CLASIFICACIÓN', empty: 'Aún no hay puntuaciones: ¡sé el primero!', loadError: 'No se pudo cargar la clasificación.', rounds: 'rondas', d: 'd', h: 'h', m: 'min',
  },
  fr: {
    guestTitle: 'Inscris-toi pour participer', guestText: 'Les comptes invités peuvent voir les tournois, mais pas figurer au classement ni gagner des XP. Associe un e-mail à ton profil pour jouer.', guestButton: 'VOIR LE PROFIL', title: 'TOURNOIS', weekend: 'WEEK-END', week: 'SEMAINE',
    weekendRule: 'Samedi et dimanche, tous les points marqués comptent. Joue autant que tu veux.',
    weekRule: 'Du lundi au dimanche, tes 5 meilleures manches de chaque jour comptent.',
    endsIn: 'Se termine dans', ended: 'Terminé', nextIn: 'Prochain week-end dans', prizes: 'RÉCOMPENSES', prizeNote: 'Les XP seront attribués aux trois premiers à la fin : bientôt disponible.',
    you: 'TA POSITION', notPlayed: 'Tu n’as pas encore joué à ce tournoi.', pts: 'pts', ranking: 'CLASSEMENT', empty: 'Aucun score pour l’instant : sois le premier !', loadError: 'Impossible de charger le classement.', rounds: 'manches', d: 'j', h: 'h', m: 'min',
  },
  de: {
    guestTitle: 'Registriere dich zum Mitmachen', guestText: 'Gastkonten können die Turniere ansehen, aber nicht platziert werden oder XP gewinnen. Verknüpfe eine E-Mail mit deinem Profil, um teilzunehmen.', guestButton: 'ZUM PROFIL', title: 'TURNIERE', weekend: 'WOCHENENDE', week: 'WOCHE',
    weekendRule: 'Samstag und Sonntag zählen alle erzielten Punkte. Spiele so viel du willst.',
    weekRule: 'Von Montag bis Sonntag zählen deine 5 besten Runden pro Tag.',
    endsIn: 'Endet in', ended: 'Beendet', nextIn: 'Nächstes Wochenende in', prizes: 'PREISE', prizeNote: 'XP-Preise gehen am Ende an die ersten drei: bald verfügbar.',
    you: 'DEINE PLATZIERUNG', notPlayed: 'Du hast in diesem Turnier noch nicht gespielt.', pts: 'Pkt.', ranking: 'RANGLISTE', empty: 'Noch keine Punkte: sei der Erste!', loadError: 'Rangliste konnte nicht geladen werden.', rounds: 'Runden', d: 'T', h: 'Std', m: 'Min',
  },
} as const;

const MEDALS = ['🥇', '🥈', '🥉'];

function flag(code: string | null): string {
  if (!code || !/^[A-Z]{2}$/.test(code)) return '';
  return String.fromCodePoint(...[...code].map((c) => 127397 + c.charCodeAt(0)));
}

function formatRemaining(ms: number, c: { d: string; h: string; m: string }): string {
  const minutes = Math.max(0, Math.floor(ms / 60000));
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  if (days > 0) return `${days}${c.d} ${hours}${c.h}`;
  if (hours > 0) return `${hours}${c.h} ${minutes % 60}${c.m}`;
  return `${minutes}${c.m}`;
}

export default function TournamentScreen({ locale, uid, registered, onBack, onTabPress }: Props) {
  const s = useS();
  const k = kkCopy[locale];
  const c = COPY[locale];
  const [kind, setKind] = useState<TournamentKind>(getPeriod('weekend').active ? 'weekend' : 'week');
  const [now, setNow] = useState(() => new Date());
  const [top, setTop] = useState<TournamentEntry[] | null>(null);
  const [mine, setMine] = useState<TournamentEntry | null>(null);
  const [myRank, setMyRank] = useState<number | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => { const id = setInterval(() => setNow(new Date()), 30000); return () => clearInterval(id); }, []);

  const period = getPeriod(kind, now);

  useEffect(() => {
    setTop(null); setMine(null); setMyRank(null); setError(false);
    const fail = (e: Error) => { console.warn('Unable to load tournament:', e); setError(true); };
    const offTop = subscribeTournamentTop(period.id, setTop, fail);
    const offMine = subscribeMyEntry(period.id, uid, setMine, fail);
    return () => { offTop(); offMine(); };
  }, [period.id, uid]);

  useEffect(() => {
    if (!mine) { setMyRank(null); return; }
    let active = true;
    void countAhead(period.id, mine.score).then((n) => { if (active) setMyRank(n + 1); }).catch(() => { if (active) setMyRank(null); });
    return () => { active = false; };
  }, [period.id, mine?.score]);

  const statusText = period.active
    ? `${c.endsIn} ${formatRemaining(period.end.getTime() - now.getTime(), c)}`
    : `${c.ended} · ${c.nextIn} ${formatRemaining(nextWeekendStart(now).getTime() - now.getTime(), c)}`;

  const tab = (value: TournamentKind, label: string) => {
    const on = kind === value;
    return (
      <Pressable key={value} onPress={() => setKind(value)} accessibilityRole="button" style={{ flex: 1, height: s(40), borderRadius: s(20), alignItems: 'center', justifyContent: 'center', marginHorizontal: s(4), backgroundColor: on ? kk.yellowTop : 'rgba(10,45,86,0.9)', borderWidth: 1, borderColor: on ? 'rgba(255,240,150,0.7)' : 'rgba(96,150,215,0.45)' }}>
        <KText style={{ fontFamily: fonts.condHeavyItalic, fontSize: s(21), color: on ? kk.navyText : kk.white }}>{label}</KText>
      </Pressable>
    );
  };

  return (
    <KKScreen locale={locale} activeTab="challenges" onTabPress={onTabPress}>
      <View style={{ height: s(50), marginTop: s(2), flexDirection: 'row', alignItems: 'center', paddingHorizontal: s(10) }}>
        <ScreenHeaderBack onPress={onBack} label={k.back} />
        <KText numberOfLines={1} style={{ flex: 1, textAlign: 'center', fontFamily: fonts.condHeavyItalic, fontSize: s(33), color: kk.white }}>{c.title}</KText>
        <View style={{ width: s(40) }} />
      </View>

      <View style={{ flexDirection: 'row', marginHorizontal: s(11), marginTop: s(6) }}>
        {tab('weekend', c.weekend)}
        {tab('week', c.week)}
      </View>

      {!registered ? (
        <KCard style={{ marginHorizontal: s(15), marginTop: s(12), padding: s(13), borderColor: 'rgba(255,210,31,0.6)' }}>
          <KText style={{ fontFamily: fonts.heavy, fontSize: s(17), color: kk.yellow }}>{c.guestTitle}</KText>
          <KText style={{ marginTop: s(4), fontFamily: fonts.semi, fontSize: s(14.5), lineHeight: s(19), color: '#D3E0F2' }}>{c.guestText}</KText>
          <Pressable onPress={() => onTabPress('profile')} accessibilityRole="button" style={{ marginTop: s(10), height: s(40), borderRadius: s(20), alignItems: 'center', justifyContent: 'center', backgroundColor: kk.yellowTop }}>
            <KText style={{ fontFamily: fonts.condHeavyItalic, fontSize: s(20), color: kk.navyText }}>{c.guestButton}</KText>
          </Pressable>
        </KCard>
      ) : null}

      <KCard style={{ marginHorizontal: s(15), marginTop: s(12), padding: s(13) }}>
        <KText style={{ fontFamily: fonts.heavy, fontSize: s(16), color: period.active ? '#7BE86D' : kk.yellow }}>{statusText}</KText>
        <KText style={{ marginTop: s(5), fontFamily: fonts.semi, fontSize: s(15), lineHeight: s(20), color: '#D3E0F2' }}>{kind === 'weekend' ? c.weekendRule : c.weekRule}</KText>
        <KText style={{ marginTop: s(10), fontFamily: fonts.heavy, fontSize: s(13), letterSpacing: 1, color: '#8FB0D6' }}>{c.prizes}</KText>
        <View style={{ flexDirection: 'row', marginTop: s(4) }}>
          {TOURNAMENT_PRIZES_XP[kind].map((xp, i) => (
            <View key={xp} style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}>
              <KText style={{ fontSize: s(20) }}>{MEDALS[i]}</KText>
              <KText style={{ marginLeft: s(5), fontFamily: fonts.heavy, fontSize: s(17), color: kk.yellow }}>+{xp} XP</KText>
            </View>
          ))}
        </View>
        <KText style={{ marginTop: s(6), fontFamily: fonts.semi, fontSize: s(12.5), lineHeight: s(16), color: '#8FB0D6' }}>{c.prizeNote}</KText>
      </KCard>

      {registered ? <KText style={{ marginHorizontal: s(17), marginTop: s(14), marginBottom: s(6), fontFamily: fonts.condHeavy, fontSize: s(17), letterSpacing: 0.8, color: '#A9C4E4' }}>{c.you}</KText> : null}
      {registered ? <KCard style={{ marginHorizontal: s(15), padding: s(12), flexDirection: 'row', alignItems: 'center' }}>
        {mine ? (
          <>
            <KText style={{ fontFamily: fonts.condHeavy, fontSize: s(34), color: kk.yellow, minWidth: s(56) }}>{myRank ? `#${myRank}` : '…'}</KText>
            <View style={{ flex: 1 }}>
              <KText numberOfLines={1} style={{ fontFamily: fonts.bold, fontSize: s(17), color: kk.white }}>{mine.nickname}</KText>
              <KText style={{ fontFamily: fonts.semi, fontSize: s(13.5), color: '#8FB0D6' }}>{mine.rounds} {c.rounds}</KText>
            </View>
            <Star size={s(20)} />
            <KText style={{ marginLeft: s(4), fontFamily: fonts.condHeavy, fontSize: s(26), color: kk.yellow }}>{mine.score} {c.pts}</KText>
          </>
        ) : (
          <KText style={{ flex: 1, fontFamily: fonts.semi, fontSize: s(15), lineHeight: s(20), color: '#D3E0F2' }}>{c.notPlayed}</KText>
        )}
      </KCard> : null}

      <KText style={{ marginHorizontal: s(17), marginTop: s(14), marginBottom: s(6), fontFamily: fonts.condHeavy, fontSize: s(17), letterSpacing: 0.8, color: '#A9C4E4' }}>{c.ranking}</KText>
      <KCard style={{ marginHorizontal: s(15), paddingHorizontal: s(12), paddingVertical: s(4) }}>
        {error ? <KText style={{ paddingVertical: s(14), fontFamily: fonts.semi, fontSize: s(15), color: '#FF8A80' }}>{c.loadError}</KText> : null}
        {!error && top && top.length === 0 ? <KText style={{ paddingVertical: s(14), fontFamily: fonts.semi, fontSize: s(15), color: '#D3E0F2' }}>{c.empty}</KText> : null}
        {(top ?? []).map((entry, i) => {
          const me = entry.uid === uid;
          return (
            <View key={entry.uid} style={{ flexDirection: 'row', alignItems: 'center', minHeight: s(40), borderBottomWidth: i === (top ?? []).length - 1 ? 0 : 1, borderBottomColor: 'rgba(120,170,230,0.16)', backgroundColor: me ? 'rgba(255,210,31,0.10)' : 'transparent' }}>
              <KText style={{ width: s(38), fontFamily: fonts.heavy, fontSize: i < 3 ? s(20) : s(16), color: kk.white }}>{i < 3 ? MEDALS[i] : `${i + 1}`}</KText>
              <KText numberOfLines={1} style={{ flex: 1, fontFamily: me ? fonts.heavy : fonts.bold, fontSize: s(16), color: me ? kk.yellow : kk.white }}>{flag(entry.countryCode)} {entry.nickname}</KText>
              <KText style={{ fontFamily: fonts.heavy, fontSize: s(16), color: kk.white }}>{entry.score} {c.pts}</KText>
            </View>
          );
        })}
      </KCard>
    </KKScreen>
  );
}
