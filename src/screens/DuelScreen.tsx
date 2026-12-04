import { registerForDuelNotifications } from '../services/pushNotifications';
import { findPlayerIdItem, findRoundItem, refreshAllFootballData } from '../services/footballData';
import { decodeRound } from '../utils/duelRound';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, Share, TextInput, View } from 'react-native';
import { kk, fonts, useS } from '../theme/kk';
import type { SupportedLocale } from '../i18n/locales';
import { kkCopy } from '../i18n/kkCopy';
import KKScreen from '../components/kk/KKScreen';
import { KCard, YellowButton } from '../components/kk/quiz';
import { KText, ScreenHeaderBack } from '../components/kk/parts';
import { DuelConfirmModal } from '../components/kk/DuelModals';
import type { TabKey } from '../components/kk/TabBar';
import type { QuizMode } from '../data/challenges';
import {
  DUEL_STAKES, DUEL_XP_ENABLED, DUELS_PER_PAIR_PER_DAY, duelBucket, duelOutcomeFor, duelsTodayWith, findRandomOpenDuel, finishDuelAsOpponent, flushPendingDuel,
  getDuel, getMyIdentity, hasPendingDuel, myStats, newDuelCode, newDuelSeed, normalizeDuelCode, otherNick, searchPlayers, startDuelAsOpponent, subscribeMyDuels,
  type Duel, type DuelBucket, type DuelOpponentChoice, type DuelRun, type PlayerHit, type StartDuelError,
} from '../services/duels';

type Props = {
  locale: SupportedLocale;
  uid: string;
  /** False for guest accounts: they see the invitations but cannot play. */
  registered: boolean;
  onBack: () => void;
  onTabPress: (tab: TabKey) => void;
  onPlay: (run: DuelRun) => void;
};

const MODES: { mode: QuizMode; name: string; icon: string }[] = [
  { mode: 'player', name: 'Player ID', icon: '🧑‍🦱' },
  { mode: 'club', name: 'Club ID', icon: '🛡️' },
  { mode: 'stadium', name: 'Stadium ID', icon: '🏟️' },
  { mode: 'career', name: 'Career Path', icon: '🛣️' },
  { mode: 'coach', name: 'Coach Path', icon: '📋' },
  { mode: 'competition', name: 'Cup ID', icon: '🌍' },
];

const COPY = {
  it: {
    title: 'DUELLI', guestTitle: 'Registrati per sfidare', guestText: 'Gli account ospite non possono giocare i duelli. Collega un’email o un account Google al tuo profilo.', guestButton: 'VAI AL PROFILO',
    newDuel: 'NUOVA SFIDA', join: 'ENTRA CON CODICE', played: 'GIOCATI', won: 'VINTI', drawn: 'PARI', lost: 'PERSI',
    rules: 'Stesse domande per tutti e due. Chi sfida gioca per primo, l’avversario ha 24 ore per rispondere, altrimenti il duello è nullo. Vince chi ha più risposte corrette, poi più punti. Massimo 3 duelli al giorno con la stessa persona.',
    xpNote: 'La posta in XP verrà assegnata a breve: per ora i duelli contano come vittorie e sconfitte.',
    toPlay: 'DA GIOCARE', waiting: 'IN ATTESA DELL’AVVERSARIO', finished: 'CONCLUSI', expired: 'SCADUTI (NULLI)', empty: 'Nessun duello ancora. Lancia la prima sfida!',
    openRandom: 'In attesa del primo avversario', openCode: 'Codice da condividere', stake: 'Posta', left: 'Scade tra', h: 'h', m: 'min', share: 'CONDIVIDI', playNow: 'GIOCA', inProgress: 'GIÀ INIZIATO', win: 'VITTORIA', loss: 'SCONFITTA', draw: 'PAREGGIO', pts: 'pt', voidTag: 'NULLO', vs: 'contro', from: 'da',
    shareText: (code: string) => `Ti sfido a Kit & Kick! Apri l’app, vai su Sfide → Duelli → Entra con codice e scrivi: ${code}. Hai 24 ore.`,
    pickMode: 'MODALITÀ', pickStake: 'POSTA IN XP', pickOpp: 'AVVERSARIO', oppNick: 'Cerca per nickname', oppRandom: 'A caso', oppCode: 'Con codice', nickHint: 'Scrivi almeno 2 lettere…', noHits: 'Nessun giocatore trovato.', chosen: 'Sfidi', start: 'GIOCA IL TUO ROUND', startNote: 'Giochi tu per primo: l’avversario risponderà alle stesse domande.',
    pickOppFirst: 'Scegli un avversario.', pairLimit: `Hai già fatto ${DUELS_PER_PAIR_PER_DAY} duelli oggi con questa persona.`, codeLabel: 'CODICE DELLA SFIDA', find: 'CERCA', randomBtn: 'ACCETTA UNA SFIDA A CASO', accept: 'ACCETTA E GIOCA', notFound: 'Sfida non trovata. Controlla il codice.', randomNone: 'Nessuna sfida casuale disponibile ora. Riprova più tardi.',
    eData: 'Per questo duello servono i dati più recenti dei giocatori: collegati a internet e riprova tra poco.', eFinished: 'Questo duello è già concluso.', eExpired: 'Questo duello è scaduto.', eOwn: 'Non puoi accettare una sfida lanciata da te.', eNotYours: 'Questa sfida è riservata a un altro giocatore.', eStarted: 'Avevi già aperto questo duello senza finirlo: conta come sconfitta.', eGeneric: 'Operazione non riuscita. Riprova.', back: 'INDIETRO',
    confirmTitle: 'Pronto a giocare?', confirmText: 'Una volta iniziato non puoi uscire: se lasci il round a metà o non lo finisci entro 30 minuti perdi il duello.', cancel: 'Annulla', go: 'Gioca', sent: 'Risultato del duello inviato.', loadError: 'Impossibile caricare i duelli.',
  },
  en: {
    title: 'DUELS', guestTitle: 'Sign up to challenge', guestText: 'Guest accounts cannot play duels. Link an email or a Google account to your profile.', guestButton: 'GO TO PROFILE',
    newDuel: 'NEW CHALLENGE', join: 'JOIN WITH CODE', played: 'PLAYED', won: 'WON', drawn: 'DRAWN', lost: 'LOST',
    rules: 'Same questions for both. The challenger plays first, the opponent has 24 hours to answer or the duel is void. Most correct answers wins, then most points. Max 3 duels a day with the same person.',
    xpNote: 'The XP stake will be awarded soon: for now duels count as wins and losses.',
    toPlay: 'TO PLAY', waiting: 'WAITING FOR OPPONENT', finished: 'FINISHED', expired: 'EXPIRED (VOID)', empty: 'No duels yet. Start the first challenge!',
    openRandom: 'Waiting for the first opponent', openCode: 'Code to share', stake: 'Stake', left: 'Ends in', h: 'h', m: 'min', share: 'SHARE', playNow: 'PLAY', inProgress: 'ALREADY STARTED', win: 'WIN', loss: 'LOSS', draw: 'DRAW', pts: 'pts', voidTag: 'VOID', vs: 'vs', from: 'from',
    shareText: (code: string) => `I challenge you on Kit & Kick! Open the app, go to Challenges → Duels → Join with code and enter: ${code}. You have 24 hours.`,
    pickMode: 'MODE', pickStake: 'XP STAKE', pickOpp: 'OPPONENT', oppNick: 'Search by nickname', oppRandom: 'Random', oppCode: 'With code', nickHint: 'Type at least 2 letters…', noHits: 'No player found.', chosen: 'Challenging', start: 'PLAY YOUR ROUND', startNote: 'You play first: your opponent will answer the same questions.',
    pickOppFirst: 'Choose an opponent.', pairLimit: `You already played ${DUELS_PER_PAIR_PER_DAY} duels today with this person.`, codeLabel: 'CHALLENGE CODE', find: 'FIND', randomBtn: 'ACCEPT A RANDOM CHALLENGE', accept: 'ACCEPT AND PLAY', notFound: 'Challenge not found. Check the code.', randomNone: 'No random challenge available now. Try again later.',
    eData: 'This duel needs the latest player data: connect to the internet and try again shortly.', eFinished: 'This duel is already finished.', eExpired: 'This duel has expired.', eOwn: 'You cannot accept your own challenge.', eNotYours: 'This challenge is reserved for another player.', eStarted: 'You had already opened this duel without finishing it: it counts as a loss.', eGeneric: 'Something went wrong. Try again.', back: 'BACK',
    confirmTitle: 'Ready to play?', confirmText: 'Once started you cannot leave: if you quit midway or do not finish within 30 minutes you lose the duel.', cancel: 'Cancel', go: 'Play', sent: 'Duel result sent.', loadError: 'Unable to load duels.',
  },
  es: {
    title: 'DUELOS', guestTitle: 'Regístrate para retar', guestText: 'Las cuentas de invitado no pueden jugar duelos. Vincula un correo o una cuenta de Google a tu perfil.', guestButton: 'IR AL PERFIL',
    newDuel: 'NUEVO RETO', join: 'ENTRAR CON CÓDIGO', played: 'JUGADOS', won: 'GANADOS', drawn: 'EMPATES', lost: 'PERDIDOS',
    rules: 'Mismas preguntas para los dos. Quien reta juega primero y el rival tiene 24 horas para responder; si no, el duelo es nulo. Gana quien tenga más aciertos y, después, más puntos. Máximo 3 duelos al día con la misma persona.',
    xpNote: 'La apuesta de XP se asignará pronto: por ahora los duelos cuentan como victorias y derrotas.',
    toPlay: 'POR JUGAR', waiting: 'ESPERANDO AL RIVAL', finished: 'TERMINADOS', expired: 'CADUCADOS (NULOS)', empty: 'Aún no hay duelos. ¡Lanza el primer reto!',
    openRandom: 'Esperando al primer rival', openCode: 'Código para compartir', stake: 'Apuesta', left: 'Termina en', h: 'h', m: 'min', share: 'COMPARTIR', playNow: 'JUGAR', inProgress: 'YA INICIADO', win: 'VICTORIA', loss: 'DERROTA', draw: 'EMPATE', pts: 'pts', voidTag: 'NULO', vs: 'contra', from: 'de',
    shareText: (code: string) => `¡Te reto en Kit & Kick! Abre la app, ve a Retos → Duelos → Entrar con código y escribe: ${code}. Tienes 24 horas.`,
    pickMode: 'MODO', pickStake: 'APUESTA EN XP', pickOpp: 'RIVAL', oppNick: 'Buscar por apodo', oppRandom: 'Al azar', oppCode: 'Con código', nickHint: 'Escribe al menos 2 letras…', noHits: 'No se encontró ningún jugador.', chosen: 'Retas a', start: 'JUEGA TU RONDA', startNote: 'Juegas tú primero: tu rival responderá las mismas preguntas.',
    pickOppFirst: 'Elige un rival.', pairLimit: `Ya has jugado ${DUELS_PER_PAIR_PER_DAY} duelos hoy con esta persona.`, codeLabel: 'CÓDIGO DEL RETO', find: 'BUSCAR', randomBtn: 'ACEPTAR UN RETO AL AZAR', accept: 'ACEPTAR Y JUGAR', notFound: 'Reto no encontrado. Revisa el código.', randomNone: 'No hay retos al azar ahora. Inténtalo más tarde.',
    eData: 'Este duelo necesita los datos más recientes de los jugadores: conéctate a internet e inténtalo de nuevo en un momento.', eFinished: 'Este duelo ya ha terminado.', eExpired: 'Este duelo ha caducado.', eOwn: 'No puedes aceptar tu propio reto.', eNotYours: 'Este reto está reservado a otro jugador.', eStarted: 'Ya habías abierto este duelo sin terminarlo: cuenta como derrota.', eGeneric: 'No se pudo completar. Inténtalo de nuevo.', back: 'VOLVER',
    confirmTitle: '¿Listo para jugar?', confirmText: 'Una vez iniciado no puedes salir: si lo abandonas a medias o no lo terminas en 30 minutos pierdes el duelo.', cancel: 'Cancelar', go: 'Jugar', sent: 'Resultado del duelo enviado.', loadError: 'No se pudieron cargar los duelos.',
  },
  fr: {
    title: 'DUELS', guestTitle: 'Inscris-toi pour défier', guestText: 'Les comptes invités ne peuvent pas jouer les duels. Associe un e-mail ou un compte Google à ton profil.', guestButton: 'VOIR LE PROFIL',
    newDuel: 'NOUVEAU DÉFI', join: 'ENTRER AVEC UN CODE', played: 'JOUÉS', won: 'GAGNÉS', drawn: 'NULS', lost: 'PERDUS',
    rules: 'Mêmes questions pour les deux. Le challenger joue en premier, l’adversaire a 24 heures pour répondre, sinon le duel est nul. Gagne celui qui a le plus de bonnes réponses, puis le plus de points. 3 duels par jour maximum avec la même personne.',
    xpNote: 'La mise en XP sera attribuée bientôt : pour l’instant les duels comptent comme victoires et défaites.',
    toPlay: 'À JOUER', waiting: 'EN ATTENTE DE L’ADVERSAIRE', finished: 'TERMINÉS', expired: 'EXPIRÉS (NULS)', empty: 'Aucun duel pour l’instant. Lance le premier défi !',
    openRandom: 'En attente du premier adversaire', openCode: 'Code à partager', stake: 'Mise', left: 'Se termine dans', h: 'h', m: 'min', share: 'PARTAGER', playNow: 'JOUER', inProgress: 'DÉJÀ COMMENCÉ', win: 'VICTOIRE', loss: 'DÉFAITE', draw: 'NUL', pts: 'pts', voidTag: 'NUL', vs: 'contre', from: 'de',
    shareText: (code: string) => `Je te défie sur Kit & Kick ! Ouvre l’app, va dans Défis → Duels → Entrer avec un code et saisis : ${code}. Tu as 24 heures.`,
    pickMode: 'MODE', pickStake: 'MISE EN XP', pickOpp: 'ADVERSAIRE', oppNick: 'Chercher par pseudo', oppRandom: 'Au hasard', oppCode: 'Avec un code', nickHint: 'Écris au moins 2 lettres…', noHits: 'Aucun joueur trouvé.', chosen: 'Tu défies', start: 'JOUE TA MANCHE', startNote: 'Tu joues en premier : ton adversaire répondra aux mêmes questions.',
    pickOppFirst: 'Choisis un adversaire.', pairLimit: `Tu as déjà joué ${DUELS_PER_PAIR_PER_DAY} duels aujourd’hui avec cette personne.`, codeLabel: 'CODE DU DÉFI', find: 'CHERCHER', randomBtn: 'ACCEPTER UN DÉFI AU HASARD', accept: 'ACCEPTER ET JOUER', notFound: 'Défi introuvable. Vérifie le code.', randomNone: 'Aucun défi aléatoire disponible. Réessaie plus tard.',
    eData: 'Ce duel nécessite les données de joueurs les plus récentes : connecte-toi à internet et réessaie dans un instant.', eFinished: 'Ce duel est déjà terminé.', eExpired: 'Ce duel a expiré.', eOwn: 'Tu ne peux pas accepter ton propre défi.', eNotYours: 'Ce défi est réservé à un autre joueur.', eStarted: 'Tu avais déjà ouvert ce duel sans le finir : c’est une défaite.', eGeneric: 'Échec de l’opération. Réessaie.', back: 'RETOUR',
    confirmTitle: 'Prêt à jouer ?', confirmText: 'Une fois commencé, tu ne peux plus quitter : si tu abandonnes en cours de route ou ne termines pas en 30 minutes, tu perds le duel.', cancel: 'Annuler', go: 'Jouer', sent: 'Résultat du duel envoyé.', loadError: 'Impossible de charger les duels.',
  },
  de: {
    title: 'DUELLE', guestTitle: 'Registriere dich zum Herausfordern', guestText: 'Gastkonten können keine Duelle spielen. Verknüpfe eine E-Mail oder ein Google-Konto mit deinem Profil.', guestButton: 'ZUM PROFIL',
    newDuel: 'NEUE HERAUSFORDERUNG', join: 'MIT CODE BEITRETEN', played: 'GESPIELT', won: 'GEWONNEN', drawn: 'REMIS', lost: 'VERLOREN',
    rules: 'Gleiche Fragen für beide. Der Herausforderer spielt zuerst, der Gegner hat 24 Stunden Zeit, sonst ist das Duell ungültig. Es gewinnt, wer mehr richtige Antworten hat, dann mehr Punkte. Höchstens 3 Duelle pro Tag mit derselben Person.',
    xpNote: 'Der XP-Einsatz wird bald vergeben: bisher zählen Duelle als Siege und Niederlagen.',
    toPlay: 'ZU SPIELEN', waiting: 'WARTEN AUF GEGNER', finished: 'BEENDET', expired: 'ABGELAUFEN (UNGÜLTIG)', empty: 'Noch keine Duelle. Starte die erste Herausforderung!',
    openRandom: 'Warten auf den ersten Gegner', openCode: 'Code zum Teilen', stake: 'Einsatz', left: 'Endet in', h: 'Std', m: 'Min', share: 'TEILEN', playNow: 'SPIELEN', inProgress: 'SCHON GESTARTET', win: 'SIEG', loss: 'NIEDERLAGE', draw: 'REMIS', pts: 'Pkt', voidTag: 'UNGÜLTIG', vs: 'gegen', from: 'von',
    shareText: (code: string) => `Ich fordere dich bei Kit & Kick heraus! Öffne die App, gehe zu Challenges → Duelle → Mit Code beitreten und gib ein: ${code}. Du hast 24 Stunden.`,
    pickMode: 'MODUS', pickStake: 'XP-EINSATZ', pickOpp: 'GEGNER', oppNick: 'Nach Spitzname suchen', oppRandom: 'Zufällig', oppCode: 'Mit Code', nickHint: 'Mindestens 2 Buchstaben eingeben…', noHits: 'Kein Spieler gefunden.', chosen: 'Du forderst heraus', start: 'DEINE RUNDE SPIELEN', startNote: 'Du spielst zuerst: Dein Gegner beantwortet dieselben Fragen.',
    pickOppFirst: 'Wähle einen Gegner.', pairLimit: `Du hast heute schon ${DUELS_PER_PAIR_PER_DAY} Duelle mit dieser Person gespielt.`, codeLabel: 'CODE DER HERAUSFORDERUNG', find: 'SUCHEN', randomBtn: 'ZUFÄLLIGE HERAUSFORDERUNG ANNEHMEN', accept: 'ANNEHMEN UND SPIELEN', notFound: 'Herausforderung nicht gefunden. Prüfe den Code.', randomNone: 'Gerade keine zufällige Herausforderung verfügbar. Versuche es später.',
    eData: 'Für dieses Duell werden die neuesten Spielerdaten benötigt: Verbinde dich mit dem Internet und versuche es gleich noch einmal.', eFinished: 'Dieses Duell ist bereits beendet.', eExpired: 'Dieses Duell ist abgelaufen.', eOwn: 'Du kannst deine eigene Herausforderung nicht annehmen.', eNotYours: 'Diese Herausforderung ist für einen anderen Spieler reserviert.', eStarted: 'Du hattest dieses Duell schon geöffnet, ohne es zu beenden: Es zählt als Niederlage.', eGeneric: 'Vorgang fehlgeschlagen. Versuche es erneut.', back: 'ZURÜCK',
    confirmTitle: 'Bereit zu spielen?', confirmText: 'Einmal gestartet kannst du nicht aussteigen: Wer mittendrin aufgibt oder nicht innerhalb von 30 Minuten fertig wird, verliert das Duell.', cancel: 'Abbrechen', go: 'Spielen', sent: 'Duellergebnis gesendet.', loadError: 'Duelle konnten nicht geladen werden.',
  },
} as const;

function flag(code: string | null): string {
  if (!code || !/^[A-Z]{2}$/.test(code)) return '';
  return String.fromCodePoint(...[...code].map((ch) => 127397 + ch.charCodeAt(0)));
}

export default function DuelScreen({ locale, uid, registered, onBack, onTabPress, onPlay }: Props) {
  const s = useS();
  const k = kkCopy[locale];
  const c = COPY[locale];
  const [view, setView] = useState<'hub' | 'create' | 'join'>('hub');
  const [duels, setDuels] = useState<Duel[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [confirmCode, setConfirmCode] = useState<string | null>(null);

  // create
  const [mode, setMode] = useState<QuizMode>('player');
  const [stake, setStake] = useState<number>(DUEL_STAKES[0]);
  const [oppType, setOppType] = useState<'user' | 'random' | 'code'>('user');
  const [search, setSearch] = useState('');
  const [hits, setHits] = useState<PlayerHit[] | null>(null);
  const [picked, setPicked] = useState<PlayerHit | null>(null);
  // join
  const [codeText, setCodeText] = useState('');
  const [preview, setPreview] = useState<Duel | null>(null);

  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(id); }, []);
  // Chi apre i duelli puo' ricevere sfide: chiede il permesso delle notifiche (una volta; se e' gia' stato dato, registra solo il telefono).
  useEffect(() => { void registerForDuelNotifications(uid, locale, true); }, [uid, locale]);

  useEffect(() => {
    setLoadError(false);
    return subscribeMyDuels(uid, setDuels, (error) => { console.warn('Unable to load duels:', error); setLoadError(true); });
  }, [uid]);

  // A result that could not be sent earlier (e.g. no connection) is retried here.
  useEffect(() => {
    if (!hasPendingDuel()) return;
    void flushPendingDuel().then((r) => { if (r) setMessage(c.sent); }).catch(() => undefined);
  }, [c.sent]);

  useEffect(() => {
    if (oppType !== 'user' || search.trim().length < 2 || picked) { setHits(null); return; }
    let active = true;
    const timer = setTimeout(() => {
      void searchPlayers(search, uid).then((r) => { if (active) setHits(r); }).catch(() => { if (active) setHits([]); });
    }, 350);
    return () => { active = false; clearTimeout(timer); };
  }, [search, oppType, picked, uid]);

  const list = duels ?? [];
  const stats = useMemo(() => myStats(list, uid), [list, uid]);
  const buckets = useMemo(() => {
    const out: Record<DuelBucket, Duel[]> = { toPlay: [], inProgress: [], waiting: [], finished: [], expired: [] };
    for (const duel of list) out[duelBucket(duel, uid, now)].push(duel);
    return out;
  }, [list, uid, now]);

  const errorText = (error: StartDuelError): string => ({
    'not-found': c.notFound, finished: c.eFinished, expired: c.eExpired, own: c.eOwn, 'not-yours': c.eNotYours, 'pair-limit': c.pairLimit, 'already-started': c.eStarted, 'data-missing': c.eData,
  })[error];

  const remaining = (ms: number) => {
    const minutes = Math.max(0, Math.floor(ms / 60000));
    return minutes >= 60 ? `${Math.floor(minutes / 60)}${c.h} ${minutes % 60}${c.m}` : `${minutes}${c.m}`;
  };

  const respond = async (code: string) => {
    setBusy(true); setMessage('');
    try {
      const me = await getMyIdentity(uid, '');
      // Con i giocatori scaricati il round contiene i codici esatti: servono i dati in memoria (e, se mancano, quelli piu' recenti).
      await refreshAllFootballData().catch(() => undefined);
      // Player ID usa i giocatori con i dati biografici (bio.json): servono anche quelli, non solo la carriera.
      const canPlay = (duel: Duel) => !duel.round || (duel.mode === 'player' ? decodeRound(duel.round, findPlayerIdItem) : decodeRound(duel.round, findRoundItem)) !== null;
      let res = await startDuelAsOpponent(code, me, list, canPlay);
      if ('error' in res && res.error === 'data-missing') {
        await refreshAllFootballData().catch(() => undefined);
        res = await startDuelAsOpponent(code, me, list, canPlay);
      }
      if ('error' in res) {
        if (res.error === 'already-started') await finishDuelAsOpponent(code, uid, { correct: 0, points: 0, forfeit: true }).catch(() => undefined);
        setMessage(errorText(res.error));
        return;
      }
      await registerForDuelNotifications(uid, locale, true);   // chiede il permesso la prima volta: serve per il risultato
      onPlay({ role: 'respond', id: res.duel.id, seed: res.duel.seed, mode: res.duel.mode, round: res.duel.round });
    } catch (error) {
      console.warn('Unable to start the duel:', error);
      setMessage(c.eGeneric);
    } finally {
      setBusy(false);
    }
  };

  const confirmAndRespond = (code: string) => setConfirmCode(code);
  const confirmModal = confirmCode ? (
    <DuelConfirmModal
      title={c.confirmTitle} text={c.confirmText} cancelLabel={c.cancel} goLabel={c.go}
      onCancel={() => setConfirmCode(null)}
      onGo={() => { const code = confirmCode; setConfirmCode(null); void respond(code); }}
    />
  ) : null;

  const startCreate = () => {
    setMessage('');
    let opponent: DuelOpponentChoice;
    if (oppType === 'user') {
      if (!picked) { setMessage(c.pickOppFirst); return; }
      if (duelsTodayWith(list, picked.uid) >= DUELS_PER_PAIR_PER_DAY) { setMessage(c.pairLimit); return; }
      opponent = { type: 'user', uid: picked.uid, nickname: picked.nickname };
    } else {
      opponent = { type: oppType };
    }
    // La prima volta chiede il permesso delle notifiche: cosi' l'avversario puo' avvisarti quando risponde.
    void registerForDuelNotifications(uid, locale, true).finally(() => onPlay({ role: 'create', id: newDuelCode(), seed: newDuelSeed(), mode, stake, opponent }));
  };

  const findByCode = async () => {
    setBusy(true); setMessage(''); setPreview(null);
    try {
      const duel = await getDuel(codeText);
      if (!duel) setMessage(c.notFound);
      else if (duel.status === 'finished') setMessage(c.eFinished);
      else if (duel.challengerUid === uid) setMessage(c.eOwn);
      else if (duel.opponentUid && duel.opponentUid !== uid) setMessage(c.eNotYours);
      else if (duelBucket(duel, uid, Date.now()) === 'expired') setMessage(c.eExpired);
      else setPreview(duel);
    } catch (error) {
      console.warn('Unable to find the duel:', error);
      setMessage(c.notFound);
    } finally {
      setBusy(false);
    }
  };

  const acceptRandom = async () => {
    setBusy(true); setMessage('');
    try {
      const duel = await findRandomOpenDuel(uid, list);
      if (!duel) setMessage(c.randomNone); else await respond(duel.id);
    } catch (error) {
      console.warn('Unable to find a random duel:', error);
      setMessage(c.eGeneric);
    } finally {
      setBusy(false);
    }
  };

  const share = (code: string) => { void Share.share({ message: c.shareText(code) }).catch(() => undefined); };

  const header = (title: string, onPress: () => void) => (
    <View style={{ height: s(50), marginTop: s(2), flexDirection: 'row', alignItems: 'center', paddingHorizontal: s(10) }}>
      <ScreenHeaderBack onPress={onPress} label={k.back} />
      <KText numberOfLines={1} style={{ flex: 1, textAlign: 'center', fontFamily: fonts.condHeavyItalic, fontSize: s(33), color: kk.white }}>{title}</KText>
      <View style={{ width: s(40) }} />
    </View>
  );
  const label = (text: string) => <KText style={{ marginHorizontal: s(17), marginTop: s(14), marginBottom: s(6), fontFamily: fonts.condHeavy, fontSize: s(17), letterSpacing: 0.8, color: '#A9C4E4' }}>{text}</KText>;
  const chip = (key: string, text: string, on: boolean, onPress: () => void, flex = true) => (
    <Pressable key={key} onPress={onPress} accessibilityRole="button" style={{ flex: flex ? 1 : undefined, minHeight: s(42), paddingHorizontal: s(8), borderRadius: s(21), alignItems: 'center', justifyContent: 'center', marginHorizontal: s(3), marginBottom: s(6), backgroundColor: on ? kk.yellowTop : 'rgba(10,45,86,0.9)', borderWidth: 1, borderColor: on ? 'rgba(255,240,150,0.7)' : 'rgba(96,150,215,0.45)' }}>
      <KText numberOfLines={1} style={{ fontFamily: fonts.condHeavyItalic, fontSize: s(19), color: on ? kk.navyText : kk.white }}>{text}</KText>
    </Pressable>
  );
  const inputStyle = { height: s(44), borderRadius: s(14), borderWidth: 1, borderColor: 'rgba(96,150,215,0.45)', backgroundColor: 'rgba(4,28,60,0.8)', paddingHorizontal: s(14), color: kk.white, fontFamily: fonts.semi, fontSize: s(16) } as const;
  const modeName = (m: QuizMode) => MODES.find((x) => x.mode === m)?.name ?? m;
  const modeIcon = (m: QuizMode) => MODES.find((x) => x.mode === m)?.icon ?? '⚽';

  const messageBox = message ? (
    <KText accessibilityRole="alert" style={{ marginHorizontal: s(17), marginTop: s(10), fontFamily: fonts.bold, fontSize: s(14.5), lineHeight: s(19), color: '#FFB3A8' }}>{message}</KText>
  ) : null;

  const guestCard = (
    <KCard style={{ marginHorizontal: s(15), marginTop: s(12), padding: s(13), borderColor: 'rgba(255,210,31,0.6)' }}>
      <KText style={{ fontFamily: fonts.heavy, fontSize: s(17), color: kk.yellow }}>{c.guestTitle}</KText>
      <KText style={{ marginTop: s(4), fontFamily: fonts.semi, fontSize: s(14.5), lineHeight: s(19), color: '#D3E0F2' }}>{c.guestText}</KText>
      <Pressable onPress={() => onTabPress('profile')} accessibilityRole="button" style={{ marginTop: s(10), height: s(40), borderRadius: s(20), alignItems: 'center', justifyContent: 'center', backgroundColor: kk.yellowTop }}>
        <KText style={{ fontFamily: fonts.condHeavyItalic, fontSize: s(20), color: kk.navyText }}>{c.guestButton}</KText>
      </Pressable>
    </KCard>
  );

  const row = (duel: Duel, bucket: DuelBucket) => {
    const other = otherNick(duel, uid);
    const outcome = duelOutcomeFor(duel, uid);
    const iAmChallenger = duel.challengerUid === uid;
    const myScore = iAmChallenger ? duel.challengerResult : duel.opponentResult;
    const theirScore = iAmChallenger ? duel.opponentResult : duel.challengerResult;
    const openCode = duel.status === 'open';
    const title = openCode ? (duel.pool === 'random' ? c.openRandom : c.openCode) : `${c.vs} ${other ?? '—'}`;
    const color = outcome === 'win' ? '#7BE86D' : outcome === 'loss' ? '#FF8A80' : kk.yellow;
    const canPlay = bucket === 'toPlay' || bucket === 'inProgress';
    return (
      <Pressable key={duel.id} disabled={!canPlay || busy || !registered} onPress={() => (bucket === 'toPlay' ? confirmAndRespond(duel.id) : void respond(duel.id))} accessibilityRole={canPlay ? 'button' : undefined}>
        <KCard style={{ marginHorizontal: s(15), marginBottom: s(8), padding: s(11), borderColor: canPlay ? 'rgba(255,210,31,0.55)' : kk.cardBorder }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <KText style={{ fontSize: s(24), marginRight: s(8) }}>{modeIcon(duel.mode)}</KText>
            <View style={{ flex: 1 }}>
              <KText numberOfLines={1} style={{ fontFamily: fonts.bold, fontSize: s(16.5), color: kk.white }}>{canPlay ? `${c.from} ${duel.challengerNick}` : title}</KText>
              <KText numberOfLines={1} style={{ fontFamily: fonts.semi, fontSize: s(13.5), color: '#8FB0D6' }}>{modeName(duel.mode)} · {c.stake} {duel.stake} XP{bucket === 'toPlay' || bucket === 'waiting' ? ` · ${c.left} ${remaining(duel.expiresAt - now)}` : ''}</KText>
            </View>
            {bucket === 'finished' && outcome ? (
              <View style={{ alignItems: 'flex-end' }}>
                <KText style={{ fontFamily: fonts.heavy, fontSize: s(15), color }}>{outcome === 'win' ? c.win : outcome === 'loss' ? c.loss : c.draw}</KText>
                {myScore && theirScore ? (
                  <>
                    <KText style={{ fontFamily: fonts.bold, fontSize: s(14), color: '#D3E0F2' }}>{myScore.correct} - {theirScore.correct}</KText>
                    <KText style={{ fontFamily: fonts.semi, fontSize: s(12.5), color: '#8FB0D6' }}>{myScore.points} - {theirScore.points} {c.pts}</KText>
                  </>
                ) : null}
              </View>
            ) : bucket === 'expired' ? <KText style={{ fontFamily: fonts.heavy, fontSize: s(14), color: '#8FB0D6' }}>{c.voidTag}</KText>
              : bucket === 'toPlay' ? <KText style={{ fontFamily: fonts.condHeavyItalic, fontSize: s(22), color: kk.yellow }}>{c.playNow}</KText>
              : bucket === 'inProgress' ? <KText style={{ fontFamily: fonts.heavy, fontSize: s(12.5), color: '#FFB3A8' }}>{c.inProgress}</KText> : null}
          </View>
          {openCode && iAmChallenger ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: s(8) }}>
              <KText style={{ flex: 1, fontFamily: fonts.condHeavy, fontSize: s(26), letterSpacing: 3, color: kk.yellow }}>{duel.id}</KText>
              <Pressable onPress={() => share(duel.id)} accessibilityRole="button" style={{ height: s(34), paddingHorizontal: s(16), borderRadius: s(17), alignItems: 'center', justifyContent: 'center', backgroundColor: kk.yellowTop }}>
                <KText style={{ fontFamily: fonts.condHeavyItalic, fontSize: s(18), color: kk.navyText }}>{c.share}</KText>
              </Pressable>
            </View>
          ) : null}
        </KCard>
      </Pressable>
    );
  };

  const section = (text: string, items: Duel[], bucket: DuelBucket, max = 10) => items.length === 0 ? null : (
    <View key={bucket}>
      {label(text)}
      {items.slice(0, max).map((duel) => row(duel, bucket))}
    </View>
  );

  if (view === 'create') {
    return (
      <KKScreen locale={locale} activeTab="challenges" onTabPress={onTabPress}>
        {header(c.newDuel, () => { setView('hub'); setMessage(''); })}
        {label(c.pickMode)}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: s(12) }}>
          {MODES.map((m) => chip(m.mode, `${m.icon} ${m.name}`, mode === m.mode, () => setMode(m.mode), false))}
        </View>
        {label(c.pickStake)}
        <View style={{ flexDirection: 'row', marginHorizontal: s(12) }}>
          {DUEL_STAKES.map((v) => chip(String(v), `${v}`, stake === v, () => setStake(v)))}
        </View>
        {label(c.pickOpp)}
        <View style={{ flexDirection: 'row', marginHorizontal: s(12) }}>
          {chip('user', c.oppNick, oppType === 'user', () => setOppType('user'))}
          {chip('random', c.oppRandom, oppType === 'random', () => setOppType('random'))}
          {chip('code', c.oppCode, oppType === 'code', () => setOppType('code'))}
        </View>
        {oppType === 'user' ? (
          <View style={{ marginHorizontal: s(15), marginTop: s(4) }}>
            {picked ? (
              <KCard style={{ padding: s(11), flexDirection: 'row', alignItems: 'center' }}>
                <KText numberOfLines={1} style={{ flex: 1, fontFamily: fonts.bold, fontSize: s(17), color: kk.white }}>{c.chosen} {flag(picked.countryCode)} {picked.nickname}</KText>
                <Pressable onPress={() => { setPicked(null); setSearch(''); }} hitSlop={8}><KText style={{ fontFamily: fonts.heavy, fontSize: s(18), color: '#55B8FF' }}>✕</KText></Pressable>
              </KCard>
            ) : (
              <>
                <TextInput value={search} onChangeText={setSearch} placeholder={c.nickHint} placeholderTextColor="#7186A1" autoCapitalize="none" autoCorrect={false} style={inputStyle} />
                {hits && hits.length === 0 ? <KText style={{ marginTop: s(8), fontFamily: fonts.semi, fontSize: s(14), color: '#8FB0D6' }}>{c.noHits}</KText> : null}
                {(hits ?? []).map((hit) => (
                  <Pressable key={hit.uid} onPress={() => { setPicked(hit); setHits(null); }} accessibilityRole="button" style={{ minHeight: s(42), flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: 'rgba(120,170,230,0.16)' }}>
                    <KText numberOfLines={1} style={{ flex: 1, fontFamily: fonts.bold, fontSize: s(16), color: kk.white }}>{flag(hit.countryCode)} {hit.nickname}</KText>
                  </Pressable>
                ))}
              </>
            )}
          </View>
        ) : null}
        <KText style={{ marginHorizontal: s(17), marginTop: s(12), fontFamily: fonts.semi, fontSize: s(14), lineHeight: s(19), color: '#8FB0D6' }}>{c.startNote}</KText>
        {messageBox}
        <View style={{ marginHorizontal: s(15), marginTop: s(12), marginBottom: s(8) }}><YellowButton label={c.start} onPress={startCreate} /></View>
      </KKScreen>
    );
  }

  if (view === 'join') {
    return (
      <KKScreen locale={locale} activeTab="challenges" onTabPress={onTabPress}>
        {header(c.join, () => { setView('hub'); setMessage(''); setPreview(null); })}
        {label(c.codeLabel)}
        <View style={{ marginHorizontal: s(15) }}>
          <TextInput value={codeText} onChangeText={(v) => { setCodeText(normalizeDuelCode(v).slice(0, 8)); setPreview(null); }} placeholder="ABCD2345" placeholderTextColor="#7186A1" autoCapitalize="characters" autoCorrect={false} maxLength={8} style={[inputStyle, { letterSpacing: 4, fontSize: s(20), textAlign: 'center' }]} />
        </View>
        <View style={{ marginHorizontal: s(15), marginTop: s(12) }}>
          {busy ? <ActivityIndicator color={kk.yellow} /> : <YellowButton label={c.find} onPress={() => { if (codeText.length === 8) void findByCode(); else setMessage(c.notFound); }} />}
        </View>
        {preview ? (
          <KCard style={{ marginHorizontal: s(15), marginTop: s(12), padding: s(13) }}>
            <KText style={{ fontFamily: fonts.heavy, fontSize: s(18), color: kk.white }}>{c.from} {flag(preview.challengerCountry)} {preview.challengerNick}</KText>
            <KText style={{ marginTop: s(3), fontFamily: fonts.semi, fontSize: s(15), color: '#D3E0F2' }}>{modeIcon(preview.mode)} {modeName(preview.mode)} · {c.stake} {preview.stake} XP · {c.left} {remaining(preview.expiresAt - now)}</KText>
            <View style={{ marginTop: s(10) }}><YellowButton label={c.accept} onPress={() => confirmAndRespond(preview.id)} /></View>
          </KCard>
        ) : null}
        {messageBox}
        <KText style={{ marginHorizontal: s(17), marginTop: s(18), fontFamily: fonts.semi, fontSize: s(14), color: '#8FB0D6' }}>— {c.oppRandom} —</KText>
        <View style={{ marginHorizontal: s(15), marginTop: s(8) }}>
          {busy ? null : <YellowButton label={c.randomBtn} onPress={() => void acceptRandom()} />}
        </View>
        {confirmModal}
      </KKScreen>
    );
  }

  return (
    <KKScreen locale={locale} activeTab="challenges" onTabPress={onTabPress}>
      {header(c.title, onBack)}
      {!registered ? guestCard : null}

      <View style={{ flexDirection: 'row', marginHorizontal: s(11), marginTop: s(8) }}>
        {[[c.played, stats.played], [c.won, stats.won], [c.drawn, stats.drawn], [c.lost, stats.lost]].map(([text, value]) => (
          <View key={String(text)} style={{ flex: 1, marginHorizontal: s(4) }}>
            <KCard style={{ paddingVertical: s(8), alignItems: 'center' }}>
              <KText style={{ fontFamily: fonts.condHeavy, fontSize: s(30), lineHeight: s(32), color: kk.yellow }}>{value}</KText>
              <KText style={{ fontFamily: fonts.heavy, fontSize: s(11.5), letterSpacing: 0.6, color: '#8FB0D6' }}>{text}</KText>
            </KCard>
          </View>
        ))}
      </View>

      {registered ? (
        <View style={{ marginHorizontal: s(15), marginTop: s(12), gap: s(8) }}>
          <YellowButton label={c.newDuel} onPress={() => { setMessage(''); setView('create'); }} />
          <YellowButton label={c.join} onPress={() => { setMessage(''); setView('join'); }} />
        </View>
      ) : null}
      {messageBox}

      <KCard style={{ marginHorizontal: s(15), marginTop: s(12), padding: s(12) }}>
        <KText style={{ fontFamily: fonts.semi, fontSize: s(14), lineHeight: s(19), color: '#D3E0F2' }}>{c.rules}</KText>
        {!DUEL_XP_ENABLED ? <KText style={{ marginTop: s(6), fontFamily: fonts.semi, fontSize: s(12.5), lineHeight: s(16), color: '#8FB0D6' }}>{c.xpNote}</KText> : null}
      </KCard>

      {loadError ? <KText style={{ marginHorizontal: s(17), marginTop: s(12), fontFamily: fonts.semi, fontSize: s(15), color: '#FF8A80' }}>{c.loadError}</KText> : null}
      {duels === null && !loadError ? <ActivityIndicator color={kk.yellow} style={{ marginTop: s(16) }} /> : null}
      {duels !== null && list.length === 0 ? <KText style={{ marginHorizontal: s(17), marginTop: s(14), fontFamily: fonts.semi, fontSize: s(15), color: '#D3E0F2' }}>{c.empty}</KText> : null}

      {section(c.toPlay, [...buckets.toPlay, ...buckets.inProgress], 'toPlay')}
      {section(c.waiting, buckets.waiting, 'waiting')}
      {section(c.finished, buckets.finished, 'finished')}
      {section(c.expired, buckets.expired, 'expired', 5)}
      <View style={{ height: s(10) }} />
      {confirmModal}
    </KKScreen>
  );
}
