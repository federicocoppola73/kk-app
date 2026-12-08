import type { SupportedLocale } from './locales';

const it = { back: 'INDIETRO', title: 'COLLEZIONI', album: 'L’UNDICI', open: 'LE MIE FIGURINE', info: 'Ricevi una figurina al giorno. I doppioni diventano XP.', prize: 'Completa l’undici e sblocca la maglia d’oro per il profilo.', done: 'RACCOLTA COMPLETA! Maglia d’oro sbloccata.', error: 'Impossibile caricare le figurine. Riprova più tardi.', newCard: 'NUOVA FIGURINA!', duplicate: 'DOPPIONE', close: 'CONTINUA' };
const en: typeof it = { back: 'BACK', title: 'COLLECTIONS', album: 'THE ELEVEN', open: 'MY CARDS', info: 'Get one card a day. Duplicates turn into XP.', prize: 'Complete the eleven to unlock the golden shirt for your profile.', done: 'COLLECTION COMPLETE! Golden shirt unlocked.', error: 'Unable to load your cards. Try again later.', newCard: 'NEW CARD!', duplicate: 'DUPLICATE', close: 'CONTINUE' };

const es: typeof it = { back: 'VOLVER', title: 'COLECCIONES', album: 'EL ONCE', open: 'MIS CROMOS', info: 'Recibe un cromo al día. Los repetidos se convierten en XP.', prize: 'Completa el once y desbloquea la camiseta de oro para tu perfil.', done: '¡COLECCIÓN COMPLETA! Camiseta de oro desbloqueada.', error: 'No se pudieron cargar los cromos. Inténtalo más tarde.', newCard: '¡NUEVO CROMO!', duplicate: 'REPETIDO', close: 'CONTINUAR' };
const fr: typeof it = { back: 'RETOUR', title: 'COLLECTIONS', album: 'LE ONZE', open: 'MES VIGNETTES', info: 'Recevez une vignette par jour. Les doublons deviennent des XP.', prize: 'Complétez le onze pour débloquer le maillot d’or sur votre profil.', done: 'COLLECTION COMPLÈTE ! Maillot d’or débloqué.', error: 'Impossible de charger les vignettes. Réessayez plus tard.', newCard: 'NOUVELLE VIGNETTE !', duplicate: 'DOUBLON', close: 'CONTINUER' };
const de: typeof it = { back: 'ZURÜCK', title: 'SAMMLUNGEN', album: 'DIE ELF', open: 'MEINE KARTEN', info: 'Du bekommst eine Karte pro Tag. Doppelte werden zu XP.', prize: 'Vervollständige die Elf und schalte das goldene Trikot für dein Profil frei.', done: 'SAMMLUNG KOMPLETT! Goldenes Trikot freigeschaltet.', error: 'Karten konnten nicht geladen werden. Bitte später erneut versuchen.', newCard: 'NEUE KARTE!', duplicate: 'DOPPELT', close: 'WEITER' };

const copies = { it, en, es, fr, de };

export const collectionsCopy = (locale: SupportedLocale) => copies[locale];
