/**
 * Notifiche push dei duelli. Il telefono si registra con un token Expo, salvato in users/{uid}/devices/{id}
 * (con la lingua, per scrivere la notifica nella lingua giusta); le Cloud Functions (functions/src/push.ts) le inviano:
 * sfida ricevuta, risultato del duello, sfida in scadenza.
 * Nessun errore esce da qui: senza permesso, senza rete o senza progetto EAS semplicemente non arrivano notifiche.
 */
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from './firebase';
import type { SupportedLocale } from '../i18n/locales';

/** Cosa fare con una notifica che arriva ad app aperta: mostrarla come banner, senza suono. */
Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

const registered = new Set<string>();

/**
 * Registra questo telefono per le notifiche. Con `ask` chiede anche il permesso (da usare dopo un'azione dell'utente,
 * per esempio quando sfida qualcuno); senza, si registra solo chi ha gia' concesso il permesso. Restituisce true se registrato.
 */
export async function registerForDuelNotifications(uid: string, locale: SupportedLocale, ask: boolean): Promise<boolean> {
  if (Platform.OS !== 'ios' && Platform.OS !== 'android') return false;
  try {
    let permission = await Notifications.getPermissionsAsync();
    if (!permission.granted && ask && permission.canAskAgain) permission = await Notifications.requestPermissionsAsync();
    if (!permission.granted) return false;

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('duels', { name: 'Duels', importance: Notifications.AndroidImportance.HIGH });
    }
    const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
    if (!projectId) {
      console.warn('Notifiche non attivate: manca extra.eas.projectId in app.json.');
      return false;
    }
    const token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
    const key = `${uid}:${token}:${locale}`;
    if (registered.has(key)) return true;
    await setDoc(doc(db, 'users', uid, 'devices', token.replace(/[^A-Za-z0-9]/g, '').slice(0, 80)), {
      token, platform: Platform.OS, locale, updatedAt: serverTimestamp(),
    });
    registered.add(key);
    return true;
  } catch (error) {
    console.warn('Unable to register for notifications:', error);
    return false;
  }
}

/** Il codice del duello contenuto in una notifica toccata (null se non e' una notifica dei duelli). */
export function duelFromNotification(response: Notifications.NotificationResponse | null | undefined): string | null {
  const data = response?.notification.request.content.data as { type?: unknown; code?: unknown } | undefined;
  return data?.type === 'duel' ? (typeof data.code === 'string' ? data.code : '') : null;
}
