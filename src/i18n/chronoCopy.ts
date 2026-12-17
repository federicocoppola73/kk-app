import type { SupportedLocale } from './locales';
import type { ChronoKind } from '../utils/chronology';

/** Testi della modalita' Chrono (le lingue sono nell'ordine it, en, es, fr, de). */
type L = Record<SupportedLocale, string>;
const l = (it: string, en: string, es: string, fr: string, de: string): L => ({ it, en, es, fr, de });

/** La domanda di un round dipende dal tipo di elemento: calciatori, club o stadi. */
export const CHRONO_QUESTION: Record<ChronoKind, L> = {
  player: l('Ordina i calciatori per anno di nascita', 'Sort the players by birth year', 'Ordena a los jugadores por año de nacimiento', 'Classe les joueurs par année de naissance', 'Sortiere die Spieler nach Geburtsjahr'),
  club: l('Ordina i club per anno di fondazione', 'Sort the clubs by founding year', 'Ordena los clubes por año de fundación', 'Classe les clubs par année de fondation', 'Sortiere die Vereine nach Gründungsjahr'),
  stadium: l('Ordina gli stadi per anno di inaugurazione', 'Sort the stadiums by opening year', 'Ordena los estadios por año de inauguración', 'Classe les stades par année d’inauguration', 'Sortiere die Stadien nach Eröffnungsjahr'),
};

/** Invito a ordinare e etichette dei due estremi: cambiano col tipo di carta (una persona e' piu' anziana, un club piu' antico). */
export const CHRONO_ORDER: Record<ChronoKind, { hint: L; first: L; last: L }> = {
  player: {
    hint: l('Tocca i calciatori dal più anziano al più giovane', 'Tap the players from oldest to youngest', 'Toca a los jugadores del mayor al más joven', 'Touche les joueurs du plus âgé au plus jeune', 'Tippe die Spieler vom ältesten zum jüngsten'),
    first: l('PIÙ ANZIANO', 'OLDEST', 'MAYOR', 'LE PLUS ÂGÉ', 'ÄLTESTER'),
    last: l('PIÙ GIOVANE', 'YOUNGEST', 'MÁS JOVEN', 'LE PLUS JEUNE', 'JÜNGSTER'),
  },
  club: {
    hint: l('Tocca i club dal più antico al più recente', 'Tap the clubs from oldest to newest', 'Toca los clubes del más antiguo al más reciente', 'Touche les clubs du plus ancien au plus récent', 'Tippe die Vereine vom ältesten zum neuesten'),
    first: l('PIÙ ANTICO', 'OLDEST', 'MÁS ANTIGUO', 'LE PLUS ANCIEN', 'ÄLTESTER'),
    last: l('PIÙ RECENTE', 'NEWEST', 'MÁS RECIENTE', 'LE PLUS RÉCENT', 'NEUESTER'),
  },
  stadium: {
    hint: l('Tocca gli stadi dal più antico al più recente', 'Tap the stadiums from oldest to newest', 'Toca los estadios del más antiguo al más reciente', 'Touche les stades du plus ancien au plus récent', 'Tippe die Stadien vom ältesten zum neuesten'),
    first: l('PIÙ ANTICO', 'OLDEST', 'MÁS ANTIGUO', 'LE PLUS ANCIEN', 'ÄLTESTES'),
    last: l('PIÙ RECENTE', 'NEWEST', 'MÁS RECIENTE', 'LE PLUS RÉCENT', 'NEUESTES'),
  },
};

export const CHRONO_TEXT = {
  attempt: l('Tentativo', 'Attempt', 'Intento', 'Essai', 'Versuch'),
  confirm: l('CONFERMA', 'CONFIRM', 'CONFIRMAR', 'CONFIRMER', 'BESTÄTIGEN'),
  inPlace: l('al posto giusto', 'in the right place', 'en su sitio', 'à la bonne place', 'an der richtigen Stelle'),
  solved: l('ORDINE GIUSTO!', 'RIGHT ORDER!', '¡ORDEN CORRECTO!', 'BON ORDRE !', 'RICHTIGE REIHENFOLGE!'),
  failed: l('TENTATIVI FINITI!', 'OUT OF ATTEMPTS!', '¡SIN INTENTOS!', 'PLUS D’ESSAIS !', 'KEINE VERSUCHE MEHR!'),
  failedDetail: l('Ecco l’ordine giusto', 'Here is the right order', 'Este es el orden correcto', 'Voici le bon ordre', 'So ist es richtig'),
  loading: l('Preparo i dati…', 'Getting the data ready…', 'Preparando los datos…', 'Préparation des données…', 'Daten werden vorbereitet …'),
  unavailable: l('Dati non ancora disponibili: apri l’app con la connessione attiva e riprova.', 'Data not available yet: open the app with a connection and try again.', 'Datos aún no disponibles: abre la app con conexión e inténtalo de nuevo.', 'Données pas encore disponibles : ouvre l’app avec une connexion et réessaie.', 'Daten noch nicht verfügbar: Öffne die App mit Internetverbindung und versuche es erneut.'),
} as const;

export const CHRONO_LEVEL = {
  veryEasy: l('FACILISSIMO', 'VERY EASY', 'MUY FÁCIL', 'TRÈS FACILE', 'SEHR LEICHT'),
  easy: l('FACILE', 'EASY', 'FÁCIL', 'FACILE', 'LEICHT'),
  medium: l('MEDIO', 'MEDIUM', 'MEDIO', 'MOYEN', 'MITTEL'),
  hard: l('DIFFICILE', 'HARD', 'DIFÍCIL', 'DIFFICILE', 'SCHWER'),
} as const;
