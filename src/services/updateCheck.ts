/**
 * Aggiornamento obbligatorio: all'avvio l'app legge un piccolo file pubblicato nel repository kk-data
 * (app-update.json) e, se la versione installata e' piu' vecchia di `minVersion`, mostra una finestra
 * che non si puo' chiudere con il pulsante per aprire lo store.
 *
 * Senza rete o con un file illeggibile non si blocca mai nessuno (si prosegue come se non ci fosse nulla).
 * Per rendere obbligatoria una versione basta cambiare `minVersion` in kk-data/app-update.json, senza nuove build.
 */
import { Platform } from 'react-native';

export const APP_UPDATE_URL = 'https://raw.githubusercontent.com/federicocoppola73/kk-data/main/app-update.json';
const ANDROID_STORE_URL = 'https://play.google.com/store/apps/details?id=com.kitkick.app';
const IOS_STORE_FALLBACK_URL = 'https://apps.apple.com/search?term=Kit%20%26%20Kick';
const TIMEOUT_MS = 8000;

export type UpdateRequired = { minVersion: string; storeUrl: string };

/** Confronto di versioni tipo 1.2.10 con 1.2.9: negativo se a < b, 0 se uguali, positivo se a > b. */
export function compareVersions(a: string, b: string): number {
  const pa = a.split('.').map((part) => parseInt(part, 10) || 0);
  const pb = b.split('.').map((part) => parseInt(part, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const diff = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

/** Restituisce i dati dell'aggiornamento solo se quello installato e' troppo vecchio; altrimenti null. */
export async function checkUpdateRequired(installedVersion: string): Promise<UpdateRequired | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(`${APP_UPDATE_URL}?t=${Date.now()}`, { signal: controller.signal });
    if (!response.ok) return null;
    const config = (await response.json()) as { minVersion?: unknown; iosUrl?: unknown; androidUrl?: unknown };
    if (typeof config.minVersion !== 'string' || !/^\d+(\.\d+)*$/.test(config.minVersion)) return null;
    if (compareVersions(installedVersion, config.minVersion) >= 0) return null;
    const custom = Platform.OS === 'ios' ? config.iosUrl : config.androidUrl;
    const storeUrl = typeof custom === 'string' && custom.startsWith('http') ? custom : Platform.OS === 'ios' ? IOS_STORE_FALLBACK_URL : ANDROID_STORE_URL;
    return { minVersion: config.minVersion, storeUrl };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
