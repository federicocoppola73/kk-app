import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, AppState, Image, Pressable, TextInput, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import type { User } from 'firebase/auth';
import { collection, onSnapshot, orderBy, query, Timestamp } from 'firebase/firestore';
import { kk, fonts, useS } from '../theme/kk';
import KKScreen from '../components/kk/KKScreen';
import { KCard } from '../components/kk/quiz';
import { KText, ScreenHeaderBack } from '../components/kk/parts';
import { img } from '../components/kk/images';
import type { TabKey } from '../components/kk/TabBar';
import { kkCopy } from '../i18n/kkCopy';
import { levelProgress } from '../utils/level';
import { levelTitle } from '../utils/levelTitle';
import { formatNumber } from '../utils/format';
import type { SupportedLocale } from '../i18n/locales';
import { db } from '../services/firebase';
import type { UserProfile } from '../services/userProfile';
import { linkSocialToGuest, refreshEmailVerified, registerWithEmail, resendVerificationEmail } from '../services/auth';
import { getAppleCredential, getGoogleCredential, isAppleAvailable, socialCopy } from '../services/socialAuth';
import PasswordInput from '../components/PasswordInput';
import { isValidEmail, MIN_PASSWORD_LENGTH } from '../utils/validation';
import CountryPicker from '../components/CountryPicker';
import { DeleteAccountModal, deleteAccountLabel } from '../components/kk/DeleteAccountModal';
import { ChangePasswordCard } from '../components/kk/ChangePasswordCard';
import { getCountryName } from '../data/countries';
import { collectionsCopy } from '../i18n/collectionsCopy';
import { badgesCopy } from '../i18n/badgesCopy';
import { isAlbumComplete, ownedCount, setAvatarChoice, subscribeAlbums } from '../services/collections';
import { subscribeBadges } from '../services/badges';
import { TOTAL_BADGE_LEVELS, badgeLevelsDone } from '../data/badges';
import { ALBUMS, AVATAR_IMAGES, TOTAL_CARDS, type AlbumId, type AvatarChoice } from '../data/collections';
import AvatarModal from '../components/kk/AvatarModal';
import { setUserCountry } from '../services/userProfile';

type Props = {
  locale: SupportedLocale;
  authUser: User;
  userProfile: UserProfile | null;
  onBack: () => void;
  onTabPress: (tab: TabKey) => void;
  onSignOut: () => void;
  onViewAllHistory: () => void;
  onViewStatistics: () => void;
  onViewCollections: () => void;
  onViewBadges: () => void;
  rank: number | null;
  nationalRank: number | null;
  pointsGlobalRank: number | null;
  pointsNationalRank: number | null;
  onOpenLeaderboard: (metric: 'xp' | 'points', scope: 'global' | 'national') => void;
};

type MatchResult = {
  id: string;
  mode: string;
  points: number;
  correctAnswers: number;
  totalQuestions: number;
  completedAt: Date | null;
  verification: string;
};

const MODE_LABELS: Record<string, Record<SupportedLocale, string>> = {
  player:{it:'Player Quiz',en:'Player Quiz',es:'Quiz de jugadores',fr:'Quiz joueurs',de:'Spieler-Quiz'},
  club:{it:'Club Quiz',en:'Club Quiz',es:'Quiz de clubes',fr:'Quiz des clubs',de:'Vereins-Quiz'},
  career:{it:'Career Path',en:'Career Path',es:'Trayectoria',fr:'Parcours',de:'Karriereweg'},
  stadium:{it:'Stadium Quiz',en:'Stadium Quiz',es:'Quiz de estadios',fr:'Quiz des stades',de:'Stadion-Quiz'},
  coach:{it:'Coach Path',en:'Coach Path',es:'Entrenador',fr:'Entraîneur',de:'Trainer'},
  competition:{it:'Cup ID',en:'Cup ID',es:'Cup ID',fr:'Cup ID',de:'Cup ID'},
  'chrono-player':{it:'Chrono Calciatori',en:'Chrono Players',es:'Chrono Jugadores',fr:'Chrono Joueurs',de:'Chrono Spieler'},
  'chrono-venue':{it:'Chrono Club & Stadi',en:'Chrono Clubs & Stadiums',es:'Chrono Clubes y Estadios',fr:'Chrono Clubs et Stades',de:'Chrono Vereine & Stadien'},
};

export default function ProfileScreen({ locale, authUser, userProfile, onBack, onTabPress, onSignOut, onViewAllHistory, onViewStatistics, onViewCollections, onViewBadges, rank, nationalRank, pointsGlobalRank, pointsNationalRank, onOpenLeaderboard }: Props) {
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [cards, setCards] = useState<{ owned: number; avatar: AvatarChoice; completed: Record<AlbumId, boolean> }>({ owned: 0, avatar: 'none', completed: { undici: false, paesi: false, tornei: false } });
  const [avatarOpen, setAvatarOpen] = useState(false);
  const [badgesDone, setBadgesDone] = useState(0);
  useEffect(() => subscribeBadges(authUser.uid, (unlocked) => setBadgesDone(badgeLevelsDone(unlocked)), (error) => console.warn('Unable to load badges:', error)), [authUser.uid]);
  useEffect(() => subscribeAlbums(authUser.uid, (counts, avatar) => setCards({
    owned: ALBUMS.reduce((sum, album) => sum + ownedCount(counts[album.id], album), 0),
    avatar,
    completed: Object.fromEntries(ALBUMS.map((album) => [album.id, isAlbumComplete(counts, album)])) as Record<AlbumId, boolean>,
  }), (error) => console.warn('Unable to load cards:', error)), [authUser.uid]);
  const chooseAvatar = (choice: AvatarChoice) => {
    setAvatarOpen(false);
    setAvatarChoice(authUser.uid, choice).catch((error) => console.warn('Unable to save avatar:', error));
  };
  // Se l'avatar scelto non è sbloccato (dati incoerenti), si mostra l'iniziale.
  const shownAvatar: AvatarChoice = cards.avatar !== 'none' && cards.completed[cards.avatar] ? cards.avatar : 'none';
  const [results, setResults] = useState<MatchResult[]>([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState(false);
  const [showRegistration, setShowRegistration] = useState(false);
  const [registrationNickname, setRegistrationNickname] = useState(authUser.displayName?.startsWith('Guest_') ? '' : authUser.displayName ?? '');
  const [registrationCountryCode, setRegistrationCountryCode] = useState<string | null>(null);
  const [countrySaving, setCountrySaving] = useState(false);
  const [countryError, setCountryError] = useState('');
  const [registrationEmail, setRegistrationEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [registrationError, setRegistrationError] = useState('');
  const [registrationBusy, setRegistrationBusy] = useState(false);
  const [registrationSuccess, setRegistrationSuccess] = useState(false);
  const [emailVerified, setEmailVerified] = useState(authUser.emailVerified);
  const [verifyBusy, setVerifyBusy] = useState(false);
  const [appleAvailable, setAppleAvailable] = useState(false);
  useEffect(() => { void isAppleAvailable().then(setAppleAvailable); }, []);
  const [verifyMessage, setVerifyMessage] = useState('');

  useEffect(() => {
    setHistoryLoading(true);
    setHistoryError(false);

    const resultsQuery = query(
      collection(db, 'users', authUser.uid, 'results'),
      orderBy('completedAt', 'desc'),
    );

    const unsubscribe = onSnapshot(resultsQuery, (snapshot) => {
      const nextResults = snapshot.docs.map((item) => {
        const data = item.data();
        return {
          id: item.id,
          mode: typeof data.mode === 'string' ? data.mode : 'unknown',
          points: typeof data.points === 'number' ? data.points : 0,
          correctAnswers: typeof data.correctAnswers === 'number' ? data.correctAnswers : 0,
          totalQuestions: typeof data.totalQuestions === 'number' ? data.totalQuestions : 10,
          completedAt: data.completedAt instanceof Timestamp ? data.completedAt.toDate() : null,
          verification: typeof data.verification === 'string' ? data.verification : 'unverified',
        };
      });
      setResults(nextResults);
      setHistoryLoading(false);
      setHistoryError(false);
    }, (error) => {
      console.warn('Unable to load quiz history from Firestore:', error);
      setHistoryLoading(false);
      setHistoryError(true);
    });

    return unsubscribe;
  }, [authUser.uid]);

  const labels = ({
    it:{back:'INDIETRO',title:'IL MIO PROFILO',guest:'Account ospite',registered:'Account registrato',progression:'PROGRESSIONE',xp:'XP TOTALI',level:'LIVELLO',points:'PUNTI',statistics:'STATISTICHE',matches:'PARTITE GIOCATE',correctAnswers:'RISPOSTE CORRETTE',accuracy:'PRECISIONE',history:'CRONOLOGIA PARTITE - ULTIME 5',viewAll:'VEDI TUTTE',loading:'Caricamento cronologia…',loadError:'Impossibile caricare la cronologia. Riprova più tardi.',empty:'Non hai ancora completato partite. Gioca una modalità per vedere qui i tuoi risultati.',unverified:'NON VERIFICATO',correct:'corrette',account:'ACCOUNT',signOut:'ESCI DALL’ACCOUNT',signOutConfirmTitle:'Conferma disconnessione',signOutConfirmMessage:'Vuoi davvero uscire dal tuo account?',guestSignOutConfirmMessage:'Stai usando un account ospite. Se esci, potresti non riuscire a recuperare questa identità e i relativi progressi. Vuoi continuare?',confirmSignOut:'ESCI',signOutHint:'Uscendo da un account ospite, non potrai recuperare questa identità automaticamente.',player:'Giocatore',createAccount:'CREA ACCOUNT E CONSERVA L’IDENTITÀ',guestInfo:'Collega un’email e una password alla tua identità ospite. Il collegamento mantiene lo stesso UID Firebase e i tuoi risultati.',nicknameLabel:'NICKNAME',nationalityLabel:'NAZIONALITÀ (FACOLTATIVA)',nationalitySaved:'NAZIONALITÀ',chooseCountry:'Aggiungi la nazionalità',countryError:'Impossibile salvare la nazionalità. Riprova.',emailLabel:'EMAIL',passwordLabel:'PASSWORD',confirmLabel:'CONFERMA PASSWORD',linkAccount:'COLLEGA ACCOUNT',cancel:'ANNULLA',required:'Compila tutti i campi.',mismatch:'Le password non coincidono.',linked:'Account creato e collegato. La tua identità Firebase è stata mantenuta.',generic:'Registrazione non riuscita. Controlla i dati e riprova.',details:'DETTAGLIO',global:'GLOBALE',national:'NAZIONALE',pointsUnit:'pt',footer:'CONOSCI IL GIOCO. DOMINA IL GIOCO.',nicknameTaken:'Questo nickname è già utilizzato. Scegline un altro.',nicknameLength:'Il nickname deve contenere da 3 a 24 caratteri.',emailTaken:'Questa email è già associata a un account.',invalidEmail:'Indirizzo email non valido.',weakPassword:'La password deve contenere almeno 6 caratteri.',network:'Connessione assente. Controlla Internet.',countryLocked:'La nazionalità è già stata impostata e non può essere modificata.'},
    en:{back:'BACK',title:'MY PROFILE',guest:'Guest account',registered:'Registered account',progression:'PROGRESSION',xp:'TOTAL XP',level:'LEVEL',points:'POINTS',statistics:'STATISTICS',matches:'MATCHES PLAYED',correctAnswers:'CORRECT ANSWERS',accuracy:'ACCURACY',history:'MATCH HISTORY - LAST 5',viewAll:'VIEW ALL',loading:'Loading match history…',loadError:'Unable to load match history. Please try again later.',empty:'You have not completed any matches yet. Play a mode to see your results here.',unverified:'UNVERIFIED',correct:'correct',account:'ACCOUNT',signOut:'SIGN OUT',signOutConfirmTitle:'Confirm sign out',signOutConfirmMessage:'Are you sure you want to sign out of your account?',guestSignOutConfirmMessage:'You are using a guest account. If you sign out, you may not be able to recover this identity and its progress. Do you want to continue?',confirmSignOut:'SIGN OUT',signOutHint:'If you sign out from a guest account, you will not be able to restore this identity automatically.',player:'Player',createAccount:'CREATE ACCOUNT & KEEP IDENTITY',guestInfo:'Link an email and password to your guest identity. Linking preserves the same Firebase UID and your results.',nicknameLabel:'NICKNAME',nationalityLabel:'NATIONALITY (OPTIONAL)',nationalitySaved:'NATIONALITY',chooseCountry:'Add nationality',countryError:'Unable to save nationality. Please try again.',emailLabel:'EMAIL',passwordLabel:'PASSWORD',confirmLabel:'CONFIRM PASSWORD',linkAccount:'LINK ACCOUNT',cancel:'CANCEL',required:'Please complete all fields.',mismatch:'Passwords do not match.',linked:'Account created and linked. Your Firebase identity has been preserved.',generic:'Registration failed. Check your details and try again.',details:'DETAILS',global:'GLOBAL',national:'NATIONAL',pointsUnit:'pts',footer:'KNOW THE GAME. OWN THE GAME.',nicknameTaken:'This nickname is already taken. Choose another one.',nicknameLength:'Nickname must contain 3 to 24 characters.',emailTaken:'This email is already in use.',invalidEmail:'Invalid email address.',weakPassword:'Password must be at least 6 characters.',network:'Network error. Check your connection.',countryLocked:'Nationality has already been set and cannot be changed.'},
    es:{back:'VOLVER',title:'MI PERFIL',guest:'Cuenta de invitado',registered:'Cuenta registrada',progression:'PROGRESO',xp:'XP TOTALES',level:'NIVEL',points:'PUNTOS',statistics:'ESTADÍSTICAS',matches:'PARTIDAS JUGADAS',correctAnswers:'RESPUESTAS CORRECTAS',accuracy:'PRECISIÓN',history:'HISTORIAL - ÚLTIMAS 5 PARTIDAS',viewAll:'VER TODAS',loading:'Cargando historial…',loadError:'No se pudo cargar el historial. Inténtalo más tarde.',empty:'Todavía no has completado partidas. Juega un modo para ver aquí tus resultados.',unverified:'NO VERIFICADO',correct:'correctas',account:'CUENTA',signOut:'CERRAR SESIÓN',signOutConfirmTitle:'Confirmar cierre de sesión',signOutConfirmMessage:'¿Seguro que quieres cerrar sesión en tu cuenta?',guestSignOutConfirmMessage:'Estás usando una cuenta de invitado. Si cierras sesión, es posible que no puedas recuperar esta identidad ni su progreso. ¿Quieres continuar?',confirmSignOut:'CERRAR SESIÓN',signOutHint:'Si cierras sesión en una cuenta de invitado, no podrás recuperar esta identidad automáticamente.',player:'Jugador',createAccount:'CREAR CUENTA Y CONSERVAR IDENTIDAD',guestInfo:'Vincula un correo y una contraseña a tu identidad de invitado. Se conservarán el mismo UID de Firebase y tus resultados.',nicknameLabel:'APODO',nationalityLabel:'NACIONALIDAD (OPCIONAL)',nationalitySaved:'NACIONALIDAD',chooseCountry:'Añadir nacionalidad',countryError:'No se pudo guardar la nacionalidad. Inténtalo de nuevo.',emailLabel:'CORREO ELECTRÓNICO',passwordLabel:'CONTRASEÑA',confirmLabel:'CONFIRMAR CONTRASEÑA',linkAccount:'VINCULAR CUENTA',cancel:'CANCELAR',required:'Completa todos los campos.',mismatch:'Las contraseñas no coinciden.',linked:'Cuenta creada y vinculada. Se ha conservado tu identidad de Firebase.',generic:'No se pudo completar el registro. Comprueba los datos e inténtalo de nuevo.',details:'DETALLES',global:'GLOBAL',national:'NACIONAL',pointsUnit:'pts',footer:'CONOCE EL JUEGO. DOMINA EL JUEGO.',nicknameTaken:'Este apodo ya está en uso. Elige otro.',nicknameLength:'El apodo debe tener entre 3 y 24 caracteres.',emailTaken:'Este correo ya está en uso.',invalidEmail:'Dirección de correo no válida.',weakPassword:'La contraseña debe tener al menos 6 caracteres.',network:'Sin conexión. Comprueba Internet.',countryLocked:'La nacionalidad ya está establecida y no se puede cambiar.'},
    fr:{back:'RETOUR',title:'MON PROFIL',guest:'Compte invité',registered:'Compte enregistré',progression:'PROGRESSION',xp:'XP TOTAUX',level:'NIVEAU',points:'POINTS',statistics:'STATISTIQUES',matches:'MATCHS JOUÉS',correctAnswers:'BONNES RÉPONSES',accuracy:'PRÉCISION',history:'HISTORIQUE - 5 DERNIERS MATCHS',viewAll:'TOUT VOIR',loading:'Chargement de l’historique…',loadError:'Impossible de charger l’historique. Réessayez plus tard.',empty:'Vous n’avez pas encore terminé de match. Jouez pour voir vos résultats ici.',unverified:'NON VÉRIFIÉ',correct:'correctes',account:'COMPTE',signOut:'SE DÉCONNECTER',signOutConfirmTitle:'Confirmer la déconnexion',signOutConfirmMessage:'Voulez-vous vraiment vous déconnecter de votre compte ?',guestSignOutConfirmMessage:'Vous utilisez un compte invité. En vous déconnectant, vous risquez de ne pas pouvoir récupérer cette identité et sa progression. Voulez-vous continuer ?',confirmSignOut:'SE DÉCONNECTER',signOutHint:'En vous déconnectant d’un compte invité, vous ne pourrez pas récupérer automatiquement cette identité.',player:'Joueur',createAccount:'CRÉER UN COMPTE ET GARDER SON IDENTITÉ',guestInfo:'Associez un e-mail et un mot de passe à votre identité invitée. Le même UID Firebase et vos résultats seront conservés.',nicknameLabel:'PSEUDONYME',nationalityLabel:'NATIONALITÉ (FACULTATIVE)',nationalitySaved:'NATIONALITÉ',chooseCountry:'Ajouter une nationalité',countryError:'Impossible d’enregistrer la nationalité. Réessayez.',emailLabel:'E-MAIL',passwordLabel:'MOT DE PASSE',confirmLabel:'CONFIRMER LE MOT DE PASSE',linkAccount:'LIER LE COMPTE',cancel:'ANNULER',required:'Veuillez remplir tous les champs.',mismatch:'Les mots de passe ne correspondent pas.',linked:'Compte créé et associé. Votre identité Firebase a été conservée.',generic:'Échec de l’inscription. Vérifiez vos informations et réessayez.',details:'DÉTAILS',global:'MONDIAL',national:'NATIONAL',pointsUnit:'pts',footer:'CONNAISSEZ LE JEU. DOMINEZ LE JEU.',nicknameTaken:'Ce pseudonyme est déjà utilisé. Choisissez-en un autre.',nicknameLength:'Le pseudonyme doit contenir entre 3 et 24 caractères.',emailTaken:'Cette adresse e-mail est déjà utilisée.',invalidEmail:'Adresse e-mail invalide.',weakPassword:'Le mot de passe doit contenir au moins 6 caractères.',network:'Connexion indisponible. Vérifiez Internet.',countryLocked:'La nationalité a déjà été définie et ne peut pas être modifiée.'},
    de:{back:'ZURÜCK',title:'MEIN PROFIL',guest:'Gastkonto',registered:'Registriertes Konto',progression:'FORTSCHRITT',xp:'GESAMTE XP',level:'LEVEL',points:'PUNKTE',statistics:'STATISTIKEN',matches:'GESPIELTE PARTIEN',correctAnswers:'RICHTIGE ANTWORTEN',accuracy:'TREFFERQUOTE',history:'SPIELVERLAUF - LETZTE 5',viewAll:'ALLE ANZEIGEN',loading:'Spielverlauf wird geladen…',loadError:'Spielverlauf konnte nicht geladen werden. Bitte später erneut versuchen.',empty:'Du hast noch keine Spiele abgeschlossen. Spiele einen Modus, um hier Ergebnisse zu sehen.',unverified:'NICHT VERIFIZIERT',correct:'richtig',account:'KONTO',signOut:'ABMELDEN',signOutConfirmTitle:'Abmeldung bestätigen',signOutConfirmMessage:'Möchtest du dich wirklich von deinem Konto abmelden?',guestSignOutConfirmMessage:'Du verwendest ein Gastkonto. Wenn du dich abmeldest, kannst du diese Identität und deinen Fortschritt möglicherweise nicht wiederherstellen. Möchtest du fortfahren?',confirmSignOut:'ABMELDEN',signOutHint:'Wenn du dich von einem Gastkonto abmeldest, kannst du diese Identität nicht automatisch wiederherstellen.',player:'Spieler',createAccount:'KONTO ERSTELLEN UND IDENTITÄT BEHALTEN',guestInfo:'Verknüpfe eine E-Mail-Adresse und ein Passwort mit deinem Gastkonto. Deine Firebase-UID und Ergebnisse bleiben erhalten.',nicknameLabel:'SPITZNAME',nationalityLabel:'NATIONALITÄT (OPTIONAL)',nationalitySaved:'NATIONALITÄT',chooseCountry:'Nationalität hinzufügen',countryError:'Nationalität konnte nicht gespeichert werden. Bitte erneut versuchen.',emailLabel:'E-MAIL',passwordLabel:'PASSWORT',confirmLabel:'PASSWORT BESTÄTIGEN',linkAccount:'KONTO VERKNÜPFEN',cancel:'ABBRECHEN',required:'Bitte fülle alle Felder aus.',mismatch:'Die Passwörter stimmen nicht überein.',linked:'Konto erstellt und verknüpft. Deine Firebase-Identität bleibt erhalten.',generic:'Registrierung fehlgeschlagen. Prüfe deine Angaben und versuche es erneut.',details:'DETAILS',global:'WELTWEIT',national:'NATIONAL',pointsUnit:'Pkt.',footer:'KENNE DAS SPIEL. BEHERRSCHE DAS SPIEL.',nicknameTaken:'Dieser Spitzname ist bereits vergeben. Wähle einen anderen.',nicknameLength:'Der Spitzname muss 3 bis 24 Zeichen lang sein.',emailTaken:'Diese E-Mail-Adresse wird bereits verwendet.',invalidEmail:'Ungültige E-Mail-Adresse.',weakPassword:'Das Passwort muss mindestens 6 Zeichen enthalten.',network:'Keine Verbindung. Überprüfe deine Internetverbindung.',countryLocked:'Die Nationalität wurde bereits festgelegt und kann nicht geändert werden.'}
  } as const)[locale];

  const verifyCopy = ({
    it: { title: 'EMAIL NON VERIFICATA', text: 'Ti abbiamo inviato un link di conferma: aprilo per verificare che l’indirizzo sia corretto. Controlla anche lo spam.', resend: 'INVIA DI NUOVO', check: 'HO VERIFICATO', sent: 'Email inviata. Controlla la posta.', pending: 'Non risulta ancora verificata.', ok: 'Email verificata!', fail: 'Operazione non riuscita. Riprova tra poco.' },
    en: { title: 'EMAIL NOT VERIFIED', text: 'We sent you a confirmation link: open it to check the address is correct. Also look in your spam folder.', resend: 'SEND AGAIN', check: 'I VERIFIED', sent: 'Email sent. Check your inbox.', pending: 'Not verified yet.', ok: 'Email verified!', fail: 'Something went wrong. Try again shortly.' },
    es: { title: 'CORREO NO VERIFICADO', text: 'Te hemos enviado un enlace de confirmación: ábrelo para comprobar que la dirección es correcta. Revisa también el spam.', resend: 'ENVIAR DE NUEVO', check: 'YA VERIFIQUÉ', sent: 'Correo enviado. Revisa tu bandeja.', pending: 'Todavía no está verificado.', ok: '¡Correo verificado!', fail: 'No se pudo completar. Inténtalo en un momento.' },
    fr: { title: 'E-MAIL NON VÉRIFIÉ', text: 'Nous vous avons envoyé un lien de confirmation : ouvrez-le pour vérifier que l’adresse est correcte. Regardez aussi dans les spams.', resend: 'RENVOYER', check: 'J’AI VÉRIFIÉ', sent: 'E-mail envoyé. Vérifiez votre boîte.', pending: 'Pas encore vérifié.', ok: 'E-mail vérifié !', fail: 'Échec de l’opération. Réessayez dans un instant.' },
    de: { title: 'E-MAIL NICHT BESTÄTIGT', text: 'Wir haben dir einen Bestätigungslink geschickt: Öffne ihn, um zu prüfen, ob die Adresse stimmt. Schau auch im Spam-Ordner nach.', resend: 'ERNEUT SENDEN', check: 'ICH HABE BESTÄTIGT', sent: 'E-Mail gesendet. Prüfe dein Postfach.', pending: 'Noch nicht bestätigt.', ok: 'E-Mail bestätigt!', fail: 'Vorgang fehlgeschlagen. Versuche es gleich erneut.' },
} as const)[locale];
  const showVerifyBanner = !authUser.isAnonymous && !!authUser.email && !emailVerified;
  const checkVerified = async (silent: boolean) => {
    try {
      const ok = await refreshEmailVerified();
      setEmailVerified(ok);
      if (!silent) setVerifyMessage(ok ? verifyCopy.ok : verifyCopy.pending);
    } catch {
      if (!silent) setVerifyMessage(verifyCopy.fail);
    }
  };
  const resendVerification = async () => {
    setVerifyBusy(true);
    setVerifyMessage('');
    try {
      await resendVerificationEmail(locale);
      setVerifyMessage(verifyCopy.sent);
    } catch (reason) {
      const code = typeof reason === 'object' && reason !== null && 'code' in reason ? String((reason as { code: unknown }).code) : '';
      setVerifyMessage(code.includes('too-many-requests') ? verifyCopy.sent : verifyCopy.fail);
    } finally {
      setVerifyBusy(false);
    }
  };
  useEffect(() => {
    if (authUser.isAnonymous || emailVerified) return;
    void checkVerified(true);
    const sub = AppState.addEventListener('change', (state) => { if (state === 'active') void checkVerified(true); });
    return () => sub.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authUser.uid, authUser.isAnonymous, emailVerified]);

  const nickname = userProfile?.nickname || authUser.displayName || labels.player;
  const email = authUser.email;
  const totalPoints = results.reduce((sum, result) => sum + result.points, 0);
  const totalCorrectAnswers = results.reduce((sum, result) => sum + result.correctAnswers, 0);
  const totalQuestions = results.reduce((sum, result) => sum + result.totalQuestions, 0);
  const accuracy = totalQuestions > 0 ? Math.round((totalCorrectAnswers / totalQuestions) * 100) : 0;
  const modeName = (mode: string) => MODE_LABELS[mode]?.[locale] ?? mode;

  const saveCountry = async (code: string) => {
    setCountrySaving(true);
    setCountryError('');
    try {
      await setUserCountry(authUser.uid, code);
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : '';
      setCountryError(message === 'country-already-set' ? labels.countryLocked : labels.countryError);
    } finally {
      setCountrySaving(false);
    }
  };

  const submitSocialLink = async (kind: 'google' | 'apple') => {
    setRegistrationError('');
    if (!registrationNickname.trim()) {
      setRegistrationError(labels.required);
      return;
    }
    setRegistrationBusy(true);
    try {
      const credential = kind === 'google' ? await getGoogleCredential() : await getAppleCredential();
      if (!credential) return;
      await linkSocialToGuest(credential, registrationNickname, registrationCountryCode ?? userProfile?.countryCode ?? null);
      setRegistrationSuccess(true);
      setShowRegistration(false);
    } catch (reason) {
      const code = typeof reason === 'object' && reason !== null && 'code' in reason ? String((reason as { code: unknown }).code) : '';
      const message = reason instanceof Error ? reason.message : '';
      if (message === 'social-unavailable') setRegistrationError(socialCopy[locale].unavailable);
      else if (message === 'nickname-already-taken') setRegistrationError(labels.nicknameTaken);
      else if (message === 'nickname-invalid-length') setRegistrationError(labels.nicknameLength);
      else if (code.includes('credential-already-in-use') || code.includes('email-already-in-use') || code.includes('account-exists-with-different-credential')) setRegistrationError(socialCopy[locale].exists);
      else if (code.includes('network-request-failed')) setRegistrationError(labels.network);
      else setRegistrationError(labels.generic);
    } finally {
      setRegistrationBusy(false);
    }
  };

  const submitRegistration = async () => {
    setRegistrationError('');
    if (!registrationNickname.trim() || !registrationEmail.trim() || !password || !confirmPassword) {
      setRegistrationError(labels.required);
      return;
    }
    if (!isValidEmail(registrationEmail)) {
      setRegistrationError(labels.invalidEmail);
      return;
    }
    if (password.length < MIN_PASSWORD_LENGTH) {
      setRegistrationError(labels.weakPassword);
      return;
    }
    if (password !== confirmPassword) {
      setRegistrationError(labels.mismatch);
      return;
    }
    setRegistrationBusy(true);
    try {
      await registerWithEmail(registrationEmail, registrationNickname, password, registrationCountryCode ?? userProfile?.countryCode ?? null, locale);
      setRegistrationSuccess(true);
      setShowRegistration(false);
      setPassword('');
      setConfirmPassword('');
    } catch (reason) {
      const code = typeof reason === 'object' && reason !== null && 'code' in reason
        ? String((reason as { code: unknown }).code)
        : '';
      const message = reason instanceof Error ? reason.message : '';
      if (message === 'nickname-already-taken') setRegistrationError(labels.nicknameTaken);
      else if (message === 'nickname-invalid-length') setRegistrationError(labels.nicknameLength);
      else if (code.includes('email-already-in-use') || code.includes('credential-already-in-use')) setRegistrationError(labels.emailTaken);
      else if (code.includes('invalid-email')) setRegistrationError(labels.invalidEmail);
      else if (code.includes('weak-password')) setRegistrationError(labels.weakPassword);
      else if (code.includes('network-request-failed')) setRegistrationError(labels.network);
      else setRegistrationError(labels.generic);
    } finally {
      setRegistrationBusy(false);
    }
  };

  const s = useS();
  const k = kkCopy[locale];
  const { shownLevel, nextLevel, xpToNext, fraction } = levelProgress(userProfile?.xp ?? null, userProfile?.level ?? null);
  const num = (n: number) => formatNumber(n, locale);
  const rankText = (value: number | null) => (value === null ? '—' : `#${value}`);

  const SectionTitle = ({ icon, text, action }: { icon?: number; text: string; action?: { label: string; onPress: () => void } }) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', marginHorizontal: s(13), marginTop: s(16), marginBottom: s(8) }}>
      {icon ? <Image source={icon} resizeMode="contain" style={{ width: s(26), height: s(26), marginRight: s(9) }} /> : null}
      <KText numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={{ flex: 1, fontFamily: fonts.condHeavyItalic, fontSize: s(24), color: kk.white, textTransform: 'uppercase' }}>{text}</KText>
      {action ? (
        <Pressable onPress={action.onPress} hitSlop={8}>
          <KText style={{ fontFamily: fonts.heavy, fontSize: s(14), letterSpacing: 0.8, color: '#55B8FF', textTransform: 'uppercase' }}>{action.label}</KText>
        </Pressable>
      ) : null}
    </View>
  );
  const Tile = ({ value, label, onPress }: { value: string; label: string; onPress?: () => void }) => (
    <Pressable disabled={!onPress} onPress={onPress} accessibilityRole={onPress ? 'button' : undefined} style={{ flex: 1 }}>
      <KCard style={{ paddingVertical: s(9), paddingHorizontal: s(6), alignItems: 'center' }}>
        <KText style={{ fontFamily: fonts.condHeavy, fontSize: s(30), lineHeight: s(32), color: kk.yellow }}>{value}</KText>
        <KText numberOfLines={2} style={{ fontFamily: fonts.heavy, fontSize: s(12), letterSpacing: 0.6, color: '#8FB0D6', marginTop: s(2), textAlign: 'center', textTransform: 'uppercase' }}>{label}</KText>
      </KCard>
    </Pressable>
  );
  const Row = ({ children }: { children: React.ReactNode }) => <View style={{ flexDirection: 'row', marginHorizontal: s(15), columnGap: s(8), marginBottom: s(8) }}>{children}</View>;
  const fieldLabel = { fontFamily: fonts.heavy, fontSize: s(13), letterSpacing: 0.8, color: '#8FB0D6', marginTop: s(10), marginBottom: s(4), textTransform: 'uppercase' as const };
  const inputStyle = { height: s(44), borderRadius: s(14), borderWidth: 1, borderColor: 'rgba(96,150,215,0.45)', backgroundColor: 'rgba(4,28,60,0.8)', paddingHorizontal: s(14), color: kk.white, fontFamily: fonts.semi, fontSize: s(16) };
  const modeArt = (mode: string) => (mode === 'chrono-player' ? img.modeChronoPlayer : mode === 'chrono-venue' ? img.modeChronoVenue : mode === 'player' ? img.modePlayer : mode === 'club' ? img.modeClub : mode === 'stadium' ? img.modeStadium : mode === 'coach' ? img.modeCoach : mode === 'competition' ? img.modeCompetition : img.modeCareer);
  const errorStyle = { fontFamily: fonts.bold, fontSize: s(14), color: '#FF6A5F', marginTop: s(8) };
  const hintStyle = { fontFamily: fonts.semi, fontSize: s(13), lineHeight: s(17), color: '#8FB0D6', marginTop: s(6) };

  return (
    <KKScreen locale={locale} activeTab="profile" onTabPress={onTabPress}>
      <View style={{ height: s(50), flexDirection: 'row', alignItems: 'center', paddingHorizontal: s(10), marginTop: s(2) }}>
        <ScreenHeaderBack onPress={onBack} label={labels.back} />
        <KText style={{ flex: 1, textAlign: 'center', fontFamily: fonts.condHeavyItalic, fontSize: s(29), color: kk.white, textTransform: 'uppercase' }}>{labels.title}</KText>
        <View style={{ width: s(40) }} />
      </View>

      <KCard style={{ marginHorizontal: s(15), marginTop: s(6), padding: s(14), flexDirection: 'row', alignItems: 'center' }}>
        <Pressable onPress={() => setAvatarOpen(true)} accessibilityRole="button" accessibilityLabel={collectionsCopy(locale).avatarTitle}>
          <View style={{ width: s(74), height: s(74), borderRadius: s(37), borderWidth: 3, borderColor: kk.yellow, backgroundColor: '#134C8E', alignItems: 'center', justifyContent: 'center' }}>
            {shownAvatar !== 'none'
              ? <Image source={AVATAR_IMAGES[shownAvatar]} resizeMode="contain" style={{ width: s(68), height: s(68) }} />
              : <KText style={{ fontFamily: fonts.condHeavy, fontSize: s(38), color: kk.white }}>{nickname.slice(0, 1).toUpperCase()}</KText>}
          </View>
          <View style={{ position: 'absolute', right: -s(2), bottom: -s(2), width: s(24), height: s(24), borderRadius: s(12), backgroundColor: kk.yellow, alignItems: 'center', justifyContent: 'center' }}>
            <KText style={{ fontFamily: fonts.heavy, fontSize: s(14), color: kk.navyText }}>✎</KText>
          </View>
        </Pressable>
        <View style={{ flex: 1, marginLeft: s(14) }}>
          <KText numberOfLines={1} style={{ fontFamily: fonts.condHeavyItalic, fontSize: s(30), lineHeight: s(32), color: kk.white }}>{nickname}</KText>
          <KText numberOfLines={1} style={{ fontFamily: fonts.bold, fontSize: s(14), color: '#8FB0D6', marginTop: s(2) }}>
            {userProfile?.countryCode ? `${getCountryName(userProfile.countryCode, locale)} · ` : ''}{authUser.isAnonymous ? labels.guest : labels.registered}
          </KText>
          {!!email && <KText numberOfLines={1} style={{ fontFamily: fonts.semi, fontSize: s(13), color: '#8FB0D6' }}>{email}</KText>}
          <KText numberOfLines={1} style={{ fontFamily: fonts.heavy, fontSize: s(15), letterSpacing: 0.4, color: kk.yellow, marginTop: s(6) }}>{levelTitle(shownLevel, locale)}</KText>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: s(2) }}>
            <KText style={{ fontFamily: fonts.heavy, fontSize: s(15), color: kk.white }}>{k.level} {shownLevel}</KText>
            <KText numberOfLines={1} style={{ flexShrink: 1, marginLeft: s(8), textAlign: 'right', fontFamily: fonts.bold, fontSize: s(13), color: '#8FB0D6' }}>{userProfile ? `${num(userProfile.xp)} XP · ${xpToNext} ${k.toLevel} ${nextLevel}` : '—'}</KText>
          </View>
          <View style={{ height: s(9), borderRadius: s(5), backgroundColor: kk.track, overflow: 'hidden', marginTop: s(5) }}>
            <LinearGradient colors={[kk.yellowTop, kk.yellowBottom]} style={{ width: `${fraction * 100}%`, height: '100%', borderRadius: s(5) }} />
          </View>
        </View>
      </KCard>

      {avatarOpen ? <AvatarModal locale={locale} initial={nickname.slice(0, 1).toUpperCase()} current={shownAvatar} completed={cards.completed} onSelect={chooseAvatar} onClose={() => setAvatarOpen(false)} /> : null}

      <Pressable onPress={onViewCollections} accessibilityRole="button">
        <KCard style={{ marginHorizontal: s(15), marginTop: s(10), padding: s(14), flexDirection: 'row', justifyContent: 'space-between' }}>
          <KText style={{ fontFamily: fonts.condHeavyItalic, fontSize: s(22), color: kk.white }}>{collectionsCopy(locale).open}</KText>
          <KText style={{ fontFamily: fonts.condHeavy, fontSize: s(22), color: kk.yellow }}>{cards.owned}/{TOTAL_CARDS}  ›</KText>
        </KCard>
      </Pressable>

      <Pressable onPress={onViewBadges} accessibilityRole="button">
        <KCard style={{ marginHorizontal: s(15), marginTop: s(10), padding: s(14), flexDirection: 'row', justifyContent: 'space-between' }}>
          <KText style={{ fontFamily: fonts.condHeavyItalic, fontSize: s(22), color: kk.white }}>{badgesCopy(locale).open}</KText>
          <KText style={{ fontFamily: fonts.condHeavy, fontSize: s(22), color: kk.yellow }}>{badgesDone}/{TOTAL_BADGE_LEVELS}  ›</KText>
        </KCard>
      </Pressable>

      {authUser.isAnonymous && !showRegistration && !registrationSuccess ? (
        <KCard style={{ marginHorizontal: s(15), marginTop: s(10), padding: s(12), flexDirection: 'row', alignItems: 'center', borderColor: 'rgba(255,210,31,0.6)' }}>
          <View style={{ flex: 1, paddingRight: s(10) }}>
            <KText numberOfLines={3} style={{ fontFamily: fonts.heavy, fontSize: s(16), lineHeight: s(19), color: kk.white, textTransform: 'uppercase' }}>{labels.createAccount}</KText>
          </View>
          <Pressable onPress={() => { setRegistrationError(''); setShowRegistration(true); }} accessibilityRole="button">
            <LinearGradient colors={[kk.yellowTop, kk.yellowBottom]} style={{ height: s(36), paddingHorizontal: s(16), borderRadius: s(18), alignItems: 'center', justifyContent: 'center' }}>
              <KText style={{ fontFamily: fonts.condHeavy, fontSize: s(19), color: kk.navyText }}>{labels.linkAccount}</KText>
            </LinearGradient>
          </Pressable>
        </KCard>
      ) : null}
      {showVerifyBanner ? (
        <KCard style={{ marginHorizontal: s(15), marginTop: s(10), padding: s(12), borderColor: 'rgba(255,210,31,0.6)' }}>
          <KText style={{ fontFamily: fonts.heavy, fontSize: s(16), letterSpacing: 0.8, color: kk.yellow }}>{verifyCopy.title}</KText>
          <KText style={{ marginTop: s(4), fontFamily: fonts.semi, fontSize: s(14), lineHeight: s(19), color: '#B8CDE8' }}>{verifyCopy.text}</KText>
          <View style={{ flexDirection: 'row', gap: s(10), marginTop: s(10) }}>
            <Pressable disabled={verifyBusy} onPress={() => void resendVerification()} style={{ flex: 1, opacity: verifyBusy ? 0.6 : 1 }}>
              <View style={{ height: s(40), borderRadius: s(20), borderWidth: 1.5, borderColor: '#55B8FF', alignItems: 'center', justifyContent: 'center' }}>
                <KText style={{ fontFamily: fonts.heavy, fontSize: s(14), letterSpacing: 0.6, color: '#55B8FF' }}>{verifyCopy.resend}</KText>
              </View>
            </Pressable>
            <Pressable onPress={() => void checkVerified(false)} style={{ flex: 1 }}>
              <LinearGradient colors={[kk.yellowTop, kk.yellowBottom]} style={{ height: s(40), borderRadius: s(20), alignItems: 'center', justifyContent: 'center' }}>
                <KText style={{ fontFamily: fonts.condHeavy, fontSize: s(18), color: kk.navyText }}>{verifyCopy.check}</KText>
              </LinearGradient>
            </Pressable>
          </View>
          {!!verifyMessage && <KText style={{ marginTop: s(8), fontFamily: fonts.bold, fontSize: s(13), color: '#8FB0D6' }}>{verifyMessage}</KText>}
        </KCard>
      ) : null}
      {registrationSuccess ? <KText style={{ marginHorizontal: s(15), marginTop: s(10), fontFamily: fonts.bold, fontSize: s(15), color: kk.green }}>{labels.linked}</KText> : null}
      {authUser.isAnonymous && showRegistration ? (
        <KCard style={{ marginHorizontal: s(15), marginTop: s(10), padding: s(14) }}>
          <KText style={hintStyle}>{labels.guestInfo}</KText>
          <KText style={fieldLabel}>{labels.nicknameLabel}</KText>
          <TextInput value={registrationNickname} onChangeText={setRegistrationNickname} placeholder={labels.nicknameLabel} placeholderTextColor="#7186A1" autoCapitalize="words" maxLength={24} style={inputStyle} />
          {!userProfile?.countryCode && (
            <>
              <KText style={fieldLabel}>{labels.nationalityLabel}</KText>
              <CountryPicker locale={locale} value={registrationCountryCode} onChange={setRegistrationCountryCode} />
            </>
          )}
          <KText style={fieldLabel}>{labels.emailLabel}</KText>
          <TextInput value={registrationEmail} onChangeText={setRegistrationEmail} placeholder="name@example.com" placeholderTextColor="#7186A1" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} style={inputStyle} />
          <KText style={fieldLabel}>{labels.passwordLabel}</KText>
          <PasswordInput value={password} onChangeText={setPassword} placeholder="••••••••" placeholderTextColor="#7186A1" style={inputStyle} />
          <KText style={fieldLabel}>{labels.confirmLabel}</KText>
          <PasswordInput value={confirmPassword} onChangeText={setConfirmPassword} placeholder="••••••••" placeholderTextColor="#7186A1" style={inputStyle} />
          <Pressable disabled={registrationBusy} onPress={() => void submitRegistration()} accessibilityRole="button" style={{ marginTop: s(14), opacity: registrationBusy ? 0.6 : 1 }}>
            <LinearGradient colors={[kk.yellowTop, kk.yellowBottom]} style={{ height: s(48), borderRadius: s(24), alignItems: 'center', justifyContent: 'center' }}>
              {registrationBusy ? <ActivityIndicator color={kk.navyText} /> : <KText style={{ fontFamily: fonts.condHeavy, fontSize: s(24), color: kk.navyText }}>{labels.linkAccount}</KText>}
            </LinearGradient>
          </Pressable>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: s(10), marginTop: s(14) }}>
            <View style={{ flex: 1, height: 1, backgroundColor: 'rgba(96,150,215,0.35)' }} />
            <KText style={{ fontFamily: fonts.heavy, fontSize: s(13), letterSpacing: 1, color: '#8FB0D6' }}>{socialCopy[locale].or}</KText>
            <View style={{ flex: 1, height: 1, backgroundColor: 'rgba(96,150,215,0.35)' }} />
          </View>
          <Pressable disabled={registrationBusy} onPress={() => void submitSocialLink('google')} accessibilityRole="button" style={{ marginTop: s(12), opacity: registrationBusy ? 0.6 : 1 }}>
            <View style={{ height: s(46), borderRadius: s(23), backgroundColor: '#FFFFFF', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: s(10) }}>
              <KText style={{ fontFamily: fonts.heavy, fontSize: s(22), color: '#4285F4' }}>G</KText>
              <KText style={{ fontFamily: fonts.heavy, fontSize: s(15), letterSpacing: 0.6, color: '#1F1F1F' }}>{socialCopy[locale].google}</KText>
            </View>
          </Pressable>
          {appleAvailable ? (
            <Pressable disabled={registrationBusy} onPress={() => void submitSocialLink('apple')} accessibilityRole="button" style={{ marginTop: s(10), opacity: registrationBusy ? 0.6 : 1 }}>
              <View style={{ height: s(46), borderRadius: s(23), backgroundColor: '#000000', borderWidth: 1, borderColor: '#3A3A3A', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: s(10) }}>
                <KText style={{ fontFamily: fonts.heavy, fontSize: s(22), color: '#FFFFFF' }}>{'\uF8FF'}</KText>
                <KText style={{ fontFamily: fonts.heavy, fontSize: s(15), letterSpacing: 0.6, color: '#FFFFFF' }}>{socialCopy[locale].apple}</KText>
              </View>
            </Pressable>
          ) : null}
          <Pressable disabled={registrationBusy} onPress={() => { setShowRegistration(false); setRegistrationError(''); }} style={{ alignItems: 'center', paddingTop: s(12) }}>
            <KText style={{ fontFamily: fonts.bold, fontSize: s(16), color: '#55B8FF' }}>{labels.cancel}</KText>
          </Pressable>
        </KCard>
      ) : null}
      {!!registrationError && <KText accessibilityRole="alert" style={[errorStyle, { marginHorizontal: s(15) }]}>{registrationError}</KText>}

      {!userProfile?.countryCode ? (
        <>
          <SectionTitle text={labels.nationalitySaved} />
          <KCard style={{ marginHorizontal: s(15), padding: s(12) }}>
            <KText style={hintStyle}>{labels.chooseCountry}</KText>
            <View style={{ marginTop: s(8) }}><CountryPicker locale={locale} value={null} onChange={(code) => void saveCountry(code)} /></View>
            {countrySaving && <ActivityIndicator color={kk.yellow} style={{ marginTop: s(10) }} />}
            {!!countryError && <KText style={errorStyle}>{countryError}</KText>}
          </KCard>
        </>
      ) : null}

      <SectionTitle icon={img.iconStar} text={labels.statistics} action={{ label: labels.details, onPress: onViewStatistics }} />
      <Row>
        <Tile value={num(userProfile?.points ?? totalPoints)} label={labels.points} />
        <Tile value={String(results.length)} label={labels.matches} />
        <Tile value={`${accuracy}%`} label={labels.accuracy} />
      </Row>
      <SectionTitle icon={img.iconTrophyHeader} text={k.leaderboard} />
      <Row>
        <Tile value={rankText(rank)} label={`XP · ${labels.global}`} onPress={() => onOpenLeaderboard('xp', 'global')} />
        <Tile value={rankText(nationalRank)} label={`XP · ${labels.national}`} onPress={() => onOpenLeaderboard('xp', 'national')} />
      </Row>
      <Row>
        <Tile value={rankText(pointsGlobalRank)} label={`${labels.points} · ${labels.global}`} onPress={() => onOpenLeaderboard('points', 'global')} />
        <Tile value={rankText(pointsNationalRank)} label={`${labels.points} · ${labels.national}`} onPress={() => onOpenLeaderboard('points', 'national')} />
      </Row>

      <SectionTitle icon={img.iconClock} text={labels.history.split(/\s[-–•]\s/)[0]} action={!historyLoading && !historyError && results.length > 5 ? { label: labels.viewAll, onPress: onViewAllHistory } : undefined} />
      {historyLoading || historyError || results.length === 0 ? (
        <KCard style={{ marginHorizontal: s(15), padding: s(14) }}>
          <KText style={{ fontFamily: fonts.semi, fontSize: s(15), color: '#8FB0D6' }}>{historyLoading ? labels.loading : historyError ? labels.loadError : labels.empty}</KText>
        </KCard>
      ) : (
        <KCard style={{ marginHorizontal: s(15), paddingHorizontal: s(14), paddingVertical: s(2) }}>
          {results.slice(0, 5).map((result, index, list) => (
            <View key={result.id} style={{ flexDirection: 'row', alignItems: 'center', minHeight: s(48), borderBottomWidth: index === list.length - 1 ? 0 : 1, borderBottomColor: 'rgba(120,170,230,0.16)' }}>
              <Image source={modeArt(result.mode)} resizeMode="cover" style={{ width: s(30), height: s(30), borderRadius: s(9) }} />
              <View style={{ flex: 1, marginLeft: s(10) }}>
                <KText numberOfLines={1} style={{ fontFamily: fonts.bold, fontSize: s(16), color: kk.white }}>{modeName(result.mode)}</KText>
                <KText numberOfLines={1} style={{ fontFamily: fonts.semi, fontSize: s(13), color: '#8FB0D6' }}>
                  {result.correctAnswers}/{result.totalQuestions} {labels.correct}{result.completedAt ? `  ·  ${result.completedAt.toLocaleDateString(locale === 'en' ? 'en-GB' : locale)}` : ''}
                </KText>
              </View>
              <KText style={{ fontFamily: fonts.heavy, fontSize: s(16), color: kk.yellow }}>{num(result.points)} {labels.pointsUnit}</KText>
            </View>
          ))}
        </KCard>
      )}

      {!authUser.isAnonymous && authUser.email && authUser.providerData.some((provider) => provider.providerId === 'password') ? <ChangePasswordCard locale={locale} /> : null}

      <Pressable
        onPress={() => Alert.alert(
          labels.signOutConfirmTitle,
          authUser.isAnonymous ? labels.guestSignOutConfirmMessage : labels.signOutConfirmMessage,
          [
            { text: labels.cancel, style: 'cancel' },
            { text: labels.confirmSignOut, style: 'destructive', onPress: onSignOut },
          ],
          { cancelable: true },
        )}
        accessibilityRole="button"
        style={{ alignItems: 'center', paddingTop: s(20), paddingBottom: s(6) }}
      >
        <KText style={{ fontFamily: fonts.bold, fontSize: s(17), color: '#FF6A5F', textTransform: 'uppercase' }}>{labels.signOut}</KText>
      </Pressable>
      {authUser.isAnonymous ? <KText style={[hintStyle, { textAlign: 'center', marginHorizontal: s(24) }]}>{labels.signOutHint}</KText> : null}
      <Pressable onPress={() => setDeleteOpen(true)} accessibilityRole="button" style={{ alignItems: 'center', paddingTop: s(16), paddingBottom: s(4) }}>
        <KText style={{ fontFamily: fonts.semi, fontSize: s(14), color: '#8FB0D6', textDecorationLine: 'underline', textTransform: 'uppercase' }}>{deleteAccountLabel(locale)}</KText>
      </Pressable>
      {deleteOpen ? <DeleteAccountModal locale={locale} onClose={() => setDeleteOpen(false)} /> : null}
      <KText style={[hintStyle, { textAlign: 'center', marginHorizontal: s(24), marginTop: s(10), color: '#7186A1' }]}>{labels.footer}</KText>
    </KKScreen>
  );
}
