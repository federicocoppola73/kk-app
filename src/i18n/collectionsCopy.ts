import type { SupportedLocale } from './locales';

const it = { back: 'INDIETRO', title: 'COLLEZIONI', album: 'L’UNDICI', open: 'LE MIE FIGURINE', info: 'Ricevi una figurina al giorno. I doppioni diventano XP.', prize: 'Completa l’undici e sblocca la maglia d’oro per il profilo.', done: 'RACCOLTA COMPLETA! Maglia d’oro sbloccata.', error: 'Impossibile caricare le figurine. Riprova più tardi.', newCard: 'NUOVA FIGURINA!', duplicate: 'DOPPIONE', close: 'CONTINUA' };
const en: typeof it = { back: 'BACK', title: 'COLLECTIONS', album: 'THE ELEVEN', open: 'MY CARDS', info: 'Get one card a day. Duplicates turn into XP.', prize: 'Complete the eleven to unlock the golden shirt for your profile.', done: 'COLLECTION COMPLETE! Golden shirt unlocked.', error: 'Unable to load your cards. Try again later.', newCard: 'NEW CARD!', duplicate: 'DUPLICATE', close: 'CONTINUE' };

export const collectionsCopy = (locale: SupportedLocale) => (locale === 'it' ? it : en);
