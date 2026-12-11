import React, { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { kk, fonts, useS } from '../theme/kk';
import type { SupportedLocale } from '../i18n/locales';
import { kkCopy } from '../i18n/kkCopy';
import KKScreen from '../components/kk/KKScreen';
import { KCard } from '../components/kk/quiz';
import { KText, ScreenHeaderBack, Star } from '../components/kk/parts';
import type { TabKey } from '../components/kk/TabBar';
import { todayKey } from '../services/dailyChallenge';
import { countAhead, getPeriod, nextWeekendStart, subscribeMyEntry, subscribeTournamentTop, TOURNAMENT_PRIZES_XP, validRounds, type TournamentEntry, type TournamentKind } from '../services/tournaments';

type Props = { locale: SupportedLocale; uid: string; /** False for guest accounts: they can watch but are not ranked. */ registered: boolean; onBack: () => void; onTabPress: (tab: TabKey) => void };

const COPY = {
  it: {
    guestTitle: 'Registrati per partecipare', guestText: 'Gli account ospite possono vedere i tornei ma non entrare in classifica né vincere XP. Collega un’email al tuo profilo per giocare.', guestButton: 'VAI AL PROFILO', title: 'TORNEI', weekend: 'WEEKEND', week: 'SETTIMANA',
    weekendRule: 'Sabato e domenica contano le tue 10 migliori partite in totale.',
    weekRule: 'Da lunedì a domenica contano le tue 5 migliori partite di ogni giorno.',
    endsIn: 'Termina tra', ended: 'Concluso', nextIn: 'Prossimo weekend tra', prizes: 'PREMI', prizeNote: 'I premi in XP vengono assegnati ai primi tre subito dopo la mezzanotte di Roma, alla chiusura del torneo.',
    you: 'LA TUA POSIZIONE', notPlayed: 'Non hai ancora giocato in questo torneo.', pts: 'pt', ranking: 'CLASSIFICA', empty: 'Ancora nessun punteggio: sii il primo!', loadError: 'Impossibile caricare la classifica.', rounds: 'round', d: 'g', h: 'h', m: 'min',
    infoTitle: 'COME FUNZIONA', infoWeekend: 'Il torneo weekend va da sabato a domenica. Del tuo weekend contano solo le 10 partite con il punteggio più alto: se ne giochi di più, una nuova partita entra solo se supera la peggiore delle 10 (che esce). Vince il totale più alto; a parità, chi ci è arrivato prima.', infoWeek: 'Il torneo settimanale va da lunedì a domenica. Ogni giorno contano solo le tue 5 partite migliori, le altre non cambiano il punteggio. Il totale è la somma dei sette giorni. A parità vince chi ci è arrivato prima.', infoPrizes: 'Premi in XP ai primi tre, assegnati subito dopo la mezzanotte di Roma, alla chiusura del torneo. Partecipano solo gli account registrati.', validLabel: 'Partite valide', toBeat: 'da battere', today: 'Oggi', dayNames: ['Dom', 'Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab'],
  },
  en: {
    guestTitle: 'Sign up to take part', guestText: 'Guest accounts can watch the tournaments but cannot be ranked or win XP. Link an email to your profile to play.', guestButton: 'GO TO PROFILE', title: 'TOURNAMENTS', weekend: 'WEEKEND', week: 'WEEK',
    weekendRule: 'On Saturday and Sunday your 10 best rounds in total count.',
    weekRule: 'From Monday to Sunday your 5 best rounds of each day count.',
    endsIn: 'Ends in', ended: 'Finished', nextIn: 'Next weekend in', prizes: 'PRIZES', prizeNote: 'XP prizes go to the top three just after midnight Rome time, when the tournament closes.',
    you: 'YOUR POSITION', notPlayed: 'You have not played in this tournament yet.', pts: 'pts', ranking: 'LEADERBOARD', empty: 'No scores yet: be the first!', loadError: 'Unable to load the leaderboard.', rounds: 'rounds', d: 'd', h: 'h', m: 'min',
    infoTitle: 'HOW IT WORKS', infoWeekend: 'The weekend tournament runs from Saturday to Sunday. Only your 10 highest-scoring rounds of the weekend count: if you play more, a new round only enters if it beats the worst of the 10 (which drops out). The highest total wins; ties go to whoever got there first.', infoWeek: 'The weekly tournament runs from Monday to Sunday. Each day only your 5 best rounds count; the others do not change your score. The total is the sum of the seven days. Ties go to whoever got there first.', infoPrizes: 'XP prizes go to the top three, awarded just after midnight Rome time, when the tournament closes. Only registered accounts take part.', validLabel: 'Valid rounds', toBeat: 'to beat', today: 'Today', dayNames: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  },
  es: {
    guestTitle: 'Regístrate para participar', guestText: 'Las cuentas de invitado pueden ver los torneos, pero no entrar en la clasificación ni ganar XP. Vincula un correo a tu perfil para jugar.', guestButton: 'IR AL PERFIL', title: 'TORNEOS', weekend: 'FIN DE SEMANA', week: 'SEMANA',
    weekendRule: 'Sábado y domingo cuentan tus 10 mejores partidas en total.',
    weekRule: 'De lunes a domingo cuentan tus 5 mejores partidas de cada día.',
    endsIn: 'Termina en', ended: 'Terminado', nextIn: 'Próximo fin de semana en', prizes: 'PREMIOS', prizeNote: 'Los premios en XP se dan a los tres primeros justo después de la medianoche de Roma, al cierre del torneo.',
    you: 'TU POSICIÓN', notPlayed: 'Todavía no has jugado en este torneo.', pts: 'pts', ranking: 'CLASIFICACIÓN', empty: 'Aún no hay puntuaciones: ¡sé el primero!', loadError: 'No se pudo cargar la clasificación.', rounds: 'rondas', d: 'd', h: 'h', m: 'min',
    infoTitle: 'CÓMO FUNCIONA', infoWeekend: 'El torneo de fin de semana va de sábado a domingo. Solo cuentan tus 10 partidas con más puntos: si juegas más, una partida nueva solo entra si supera la peor de las 10 (que sale). Gana el total más alto; en caso de empate, quien llegó antes.', infoWeek: 'El torneo semanal va de lunes a domingo. Cada día solo cuentan tus 5 mejores partidas; las demás no cambian tu puntuación. El total es la suma de los siete días. En caso de empate gana quien llegó antes.', infoPrizes: 'Premios en XP para los tres primeros, otorgados justo después de la medianoche de Roma, al cierre del torneo. Solo participan las cuentas registradas.', validLabel: 'Partidas válidas', toBeat: 'por superar', today: 'Hoy', dayNames: ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'],
  },
  fr: {
    guestTitle: 'Inscris-toi pour participer', guestText: 'Les comptes invités peuvent voir les tournois, mais pas figurer au classement ni gagner des XP. Associe un e-mail à ton profil pour jouer.', guestButton: 'VOIR LE PROFIL', title: 'TOURNOIS', weekend: 'WEEK-END', week: 'SEMAINE',
    weekendRule: 'Samedi et dimanche, tes 10 meilleures parties au total comptent.',
    weekRule: 'Du lundi au dimanche, tes 5 meilleures parties de chaque jour comptent.',
    endsIn: 'Se termine dans', ended: 'Terminé', nextIn: 'Prochain week-end dans', prizes: 'RÉCOMPENSES', prizeNote: 'Les XP sont attribués aux trois premiers juste après minuit (heure de Rome), à la clôture du tournoi.',
    you: 'TA POSITION', notPlayed: 'Tu n’as pas encore joué à ce tournoi.', pts: 'pts', ranking: 'CLASSEMENT', empty: 'Aucun score pour l’instant : sois le premier !', loadError: 'Impossible de charger le classement.', rounds: 'manches', d: 'j', h: 'h', m: 'min',
    infoTitle: 'COMMENT ÇA MARCHE', infoWeekend: 'Le tournoi du week-end va du samedi au dimanche. Seules tes 10 meilleures parties comptent : si tu en joues plus, une nouvelle partie n’entre que si elle dépasse la pire des 10 (qui sort). Le total le plus élevé gagne ; à égalité, celui qui y est arrivé le premier.', infoWeek: 'Le tournoi de la semaine va du lundi au dimanche. Chaque jour, seules tes 5 meilleures parties comptent ; les autres ne changent pas ton score. Le total est la somme des sept jours. À égalité, celui qui y est arrivé le premier gagne.', infoPrizes: 'XP pour les trois premiers, attribués juste après minuit (heure de Rome), à la clôture du tournoi. Seuls les comptes enregistrés participent.', validLabel: 'Parties valides', toBeat: 'à battre', today: 'Aujourd’hui', dayNames: ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'],
  },
  de: {
    guestTitle: 'Registriere dich zum Mitmachen', guestText: 'Gastkonten können die Turniere ansehen, aber nicht platziert werden oder XP gewinnen. Verknüpfe eine E-Mail mit deinem Profil, um teilzunehmen.', guestButton: 'ZUM PROFIL', title: 'TURNIERE', weekend: 'WOCHENENDE', week: 'WOCHE',
    weekendRule: 'Samstag und Sonntag zählen deine 10 besten Partien insgesamt.',
    weekRule: 'Von Montag bis Sonntag zählen deine 5 besten Partien pro Tag.',
    endsIn: 'Endet in', ended: 'Beendet', nextIn: 'Nächstes Wochenende in', prizes: 'PREISE', prizeNote: 'XP-Preise gehen direkt nach Mitternacht (Rom) zum Turnierende an die ersten drei.',
    you: 'DEINE PLATZIERUNG', notPlayed: 'Du hast in diesem Turnier noch nicht gespielt.', pts: 'Pkt.', ranking: 'RANGLISTE', empty: 'Noch keine Punkte: sei der Erste!', loadError: 'Rangliste konnte nicht geladen werden.', rounds: 'Runden', d: 'T', h: 'Std', m: 'Min',
    infoTitle: 'SO FUNKTIONIERT ES', infoWeekend: 'Das Wochenendturnier läuft von Samstag bis Sonntag. Es zählen nur deine 10 punktbesten Partien: Spielst du mehr, kommt eine neue Partie nur hinein, wenn sie die schlechteste der 10 übertrifft (sie fällt heraus). Die höchste Summe gewinnt; bei Gleichstand, wer zuerst dort war.', infoWeek: 'Das Wochenturnier läuft von Montag bis Sonntag. Pro Tag zählen nur deine 5 besten Partien, die übrigen ändern deine Punkte nicht. Die Summe ergibt sich aus den sieben Tagen. Bei Gleichstand gewinnt, wer zuerst dort war.', infoPrizes: 'XP-Preise für die ersten drei, direkt nach Mitternacht (Rom) zum Turnierende. Nur registrierte Konten nehmen teil.', validLabel: 'Gültige Partien', toBeat: 'zu schlagen', today: 'Heute', dayNames: ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'],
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
  const [infoOpen, setInfoOpen] = useState(false);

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
        <View style={{ marginTop: s(5), flexDirection: 'row', alignItems: 'flex-start' }}>
          <KText style={{ flex: 1, fontFamily: fonts.semi, fontSize: s(16.5), lineHeight: s(22), color: '#D3E0F2' }}>{kind === 'weekend' ? c.weekendRule : c.weekRule}</KText>
          <Pressable onPress={() => setInfoOpen((v) => !v)} accessibilityRole="button" accessibilityLabel={c.infoTitle} hitSlop={8} style={{ marginLeft: s(8), width: s(26), height: s(26), borderRadius: s(13), alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: infoOpen ? kk.yellow : '#8FB0D6' }}>
            <KText style={{ fontFamily: fonts.heavy, fontSize: s(15), color: infoOpen ? kk.yellow : '#8FB0D6' }}>i</KText>
          </Pressable>
        </View>
        {infoOpen ? (
          <View style={{ marginTop: s(8), padding: s(10), borderRadius: s(10), backgroundColor: 'rgba(8,30,62,0.7)', borderWidth: 1, borderColor: 'rgba(143,176,214,0.4)' }}>
            <KText style={{ fontFamily: fonts.heavy, fontSize: s(15), letterSpacing: 1, color: kk.yellow }}>{c.infoTitle}</KText>
            <KText style={{ marginTop: s(4), fontFamily: fonts.semi, fontSize: s(16), lineHeight: s(22), color: '#D3E0F2' }}>{kind === 'weekend' ? c.infoWeekend : c.infoWeek}</KText>
            <KText style={{ marginTop: s(6), fontFamily: fonts.semi, fontSize: s(15.5), lineHeight: s(21), color: '#8FB0D6' }}>{c.infoPrizes}</KText>
          </View>
        ) : null}
        <KText style={{ marginTop: s(10), fontFamily: fonts.heavy, fontSize: s(15), letterSpacing: 1, color: '#8FB0D6' }}>{c.prizes}</KText>
        <View style={{ flexDirection: 'row', marginTop: s(4) }}>
          {TOURNAMENT_PRIZES_XP[kind].map((xp, i) => (
            <View key={xp} style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}>
              <KText style={{ fontSize: s(20) }}>{MEDALS[i]}</KText>
              <KText style={{ marginLeft: s(5), fontFamily: fonts.heavy, fontSize: s(17), color: kk.yellow }}>+{xp} XP</KText>
            </View>
          ))}
        </View>
        <KText style={{ marginTop: s(6), fontFamily: fonts.semi, fontSize: s(14.5), lineHeight: s(19), color: '#8FB0D6' }}>{c.prizeNote}</KText>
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

      {registered ? (() => {
        const info = validRounds(kind, mine, todayKey(now));
        const dayRows = kind === 'week' ? Object.entries(mine?.days ?? {}).sort(([a], [b]) => a.localeCompare(b)) : [];
        return (
          <KCard style={{ marginHorizontal: s(15), marginTop: s(8), padding: s(12) }}>
            <KText style={{ fontFamily: fonts.bold, fontSize: s(16.5), lineHeight: s(22), color: '#D3E0F2' }}>
              {kind === 'week' ? `${c.today} · ` : ''}{c.validLabel}: <KText style={{ fontFamily: fonts.heavy, color: kk.yellow }}>{info.valid}/{info.max}</KText>
              {info.valid >= info.max ? ` · ${c.toBeat}: ${info.toBeat} ${c.pts}` : ''}
            </KText>
            {dayRows.length > 0 ? (
              <KText style={{ marginTop: s(6), fontFamily: fonts.semi, fontSize: s(15), lineHeight: s(21), color: '#8FB0D6' }}>
                {dayRows.map(([day, list]) => `${c.dayNames[new Date(`${day}T12:00:00`).getDay()]} ${list.reduce((a, b) => a + b, 0)}`).join('  ·  ')}
              </KText>
            ) : null}
          </KCard>
        );
      })() : null}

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
