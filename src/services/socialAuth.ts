import { GoogleAuthProvider, OAuthProvider, type AuthCredential } from 'firebase/auth';
import { Platform } from 'react-native';
import type { SupportedLocale } from '../i18n/locales';

/**
 * Credenziali Google e Apple. I moduli nativi vengono caricati solo al momento
 * dell'uso: in Expo Go (dove Google non esiste) l'app continua a funzionare e
 * mostra un messaggio invece di andare in errore all'avvio.
 */

const GOOGLE_WEB_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
// ID client OAuth iOS (non è un segreto): serve su iPhone perché l'app non usa il file GoogleService-Info.plist.
const GOOGLE_IOS_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID ?? '177867688081-omn5f63pov9fdbh47rrqcu0fk57f05ns.apps.googleusercontent.com';

function loadGoogleModule(): any {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('@react-native-google-signin/google-signin');
  } catch {
    return null;
  }
}

/** Restituisce null se l'utente annulla; lancia 'social-unavailable' se il modulo non c'è. */
export async function getGoogleCredential(): Promise<AuthCredential | null> {
  const module = loadGoogleModule();
  if (!module || !GOOGLE_WEB_CLIENT_ID) throw new Error('social-unavailable');
  const { GoogleSignin, isErrorWithCode, statusCodes } = module;
  try {
    GoogleSignin.configure({ webClientId: GOOGLE_WEB_CLIENT_ID, iosClientId: GOOGLE_IOS_CLIENT_ID });
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    const response = await GoogleSignin.signIn();
    if (response?.type !== 'success') return null;
    const idToken: string | undefined = response.data?.idToken;
    if (!idToken) throw new Error('social-no-token');
    // Esce dall'account Google del dispositivo così al prossimo accesso si può scegliere un altro account.
    void GoogleSignin.signOut().catch(() => undefined);
    return GoogleAuthProvider.credential(idToken);
  } catch (error) {
    if (isErrorWithCode?.(error)) {
      const code = (error as { code?: string }).code;
      if (code === statusCodes.SIGN_IN_CANCELLED || code === statusCodes.IN_PROGRESS) return null;
    }
    throw error;
  }
}

export async function isAppleAvailable(): Promise<boolean> {
  if (Platform.OS !== 'ios') return false;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const AppleAuthentication = require('expo-apple-authentication');
    return await AppleAuthentication.isAvailableAsync();
  } catch {
    return false;
  }
}

/** Restituisce null se l'utente annulla. */
export async function getAppleCredential(): Promise<AuthCredential | null> {
  let AppleAuthentication: any;
  let Crypto: any;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    AppleAuthentication = require('expo-apple-authentication');
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    Crypto = require('expo-crypto');
  } catch {
    throw new Error('social-unavailable');
  }
  if (!(await AppleAuthentication.isAvailableAsync())) throw new Error('social-unavailable');
  const rawNonce: string = Crypto.randomUUID();
  const hashedNonce: string = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, rawNonce);
  try {
    const apple = await AppleAuthentication.signInAsync({
      requestedScopes: [AppleAuthentication.AppleAuthenticationScope.EMAIL],
      nonce: hashedNonce,
    });
    if (!apple?.identityToken) throw new Error('social-no-token');
    return new OAuthProvider('apple.com').credential({ idToken: apple.identityToken, rawNonce });
  } catch (error) {
    if (typeof error === 'object' && error !== null && (error as { code?: string }).code === 'ERR_REQUEST_CANCELED') return null;
    throw error;
  }
}

export const socialCopy: Record<SupportedLocale, { or: string; google: string; apple: string; unavailable: string; exists: string; intro: string }> = {
  it: { or: 'OPPURE', google: 'CONTINUA CON GOOGLE', apple: 'CONTINUA CON APPLE', unavailable: 'Accesso non disponibile in questa versione dell’app (Expo Go). Usa l’app installata.', exists: 'Esiste già un account con questa email o con questo profilo. Accedi dalla schermata iniziale.', intro: 'Scegli il nickname con cui comparirai in classifica.' },
  en: { or: 'OR', google: 'CONTINUE WITH GOOGLE', apple: 'CONTINUE WITH APPLE', unavailable: 'Sign-in is not available in this version of the app (Expo Go). Use the installed app.', exists: 'An account already exists with this email or profile. Sign in from the start screen.', intro: 'Choose the nickname you will appear with on the leaderboard.' },
  es: { or: 'O', google: 'CONTINUAR CON GOOGLE', apple: 'CONTINUAR CON APPLE', unavailable: 'El acceso no está disponible en esta versión de la app (Expo Go). Usa la app instalada.', exists: 'Ya existe una cuenta con este correo o perfil. Inicia sesión desde la pantalla inicial.', intro: 'Elige el apodo con el que aparecerás en la clasificación.' },
  fr: { or: 'OU', google: 'CONTINUER AVEC GOOGLE', apple: 'CONTINUER AVEC APPLE', unavailable: 'Connexion indisponible dans cette version de l’app (Expo Go). Utilisez l’app installée.', exists: 'Un compte existe déjà avec cet e-mail ou ce profil. Connectez-vous depuis l’écran d’accueil.', intro: 'Choisissez le pseudonyme avec lequel vous apparaîtrez au classement.' },
  de: { or: 'ODER', google: 'MIT GOOGLE FORTFAHREN', apple: 'MIT APPLE FORTFAHREN', unavailable: 'Die Anmeldung ist in dieser App-Version (Expo Go) nicht verfügbar. Nutze die installierte App.', exists: 'Mit dieser E-Mail oder diesem Profil existiert bereits ein Konto. Melde dich auf dem Startbildschirm an.', intro: 'Wähle den Spitznamen, mit dem du in der Rangliste erscheinst.' },
};
