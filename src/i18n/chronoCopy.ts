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

export const CHRONO_TEXT = {
  hint: l('Tocca le carte dalla più antica alla più recente', 'Tap the cards from oldest to newest', 'Toca las cartas de la más antigua a la más reciente', 'Touche les cartes de la plus ancienne à la plus récente', 'Tippe die Karten von der ältesten zur neuesten an'),
  attempt: l('Tentativo', 'Attempt', 'Intento', 'Essai', 'Versuch'),
  confirm: l('CONFERMA', 'CONFIRM', 'CONFIRMAR', 'CONFIRMER', 'BESTÄTIGEN'),
  inPlace: l('al posto giusto', 'in the right place', 'en su sitio', 'à la bonne place', 'an der richtigen Stelle'),
  solved: l('ORDINE GIUSTO!', 'RIGHT ORDER!', '¡ORDEN CORRECTO!', 'BON ORDRE !', 'RICHTIGE REIHENFOLGE!'),
  failed: l('TENTATIVI FINITI!', 'OUT OF ATTEMPTS!', '¡SIN INTENTOS!', 'PLUS D’ESSAIS !', 'KEINE VERSUCHE MEHR!'),
  failedDetail: l('Ecco l’ordine giusto', 'Here is the right order', 'Este es el orden correcto', 'Voici le bon ordre', 'So ist es richtig'),
  oldest: l('PIÙ ANTICA', 'OLDEST', 'MÁS ANTIGUA', 'PLUS ANCIENNE', 'ÄLTESTE'),
  newest: l('PIÙ RECENTE', 'NEWEST', 'MÁS RECIENTE', 'PLUS RÉCENTE', 'NEUESTE'),
  loading: l('Preparo i dati…', 'Getting the data ready…', 'Preparando los datos…', 'Préparation des données…', 'Daten werden vorbereitet …'),
  unavailable: l('Dati non ancora disponibili: apri l’app con la connessione attiva e riprova.', 'Data not available yet: open the app with a connection and try again.', 'Datos aún no disponibles: abre la app con conexión e inténtalo de nuevo.', 'Données pas encore disponibles : ouvre l’app avec une connexion et réessaie.', 'Daten noch nicht verfügbar: Öffne die App mit Internetverbindung und versuche es erneut.'),
} as const;

export const CHRONO_LEVEL = {
  veryEasy: l('FACILISSIMO', 'VERY EASY', 'MUY FÁCIL', 'TRÈS FACILE', 'SEHR LEICHT'),
  easy: l('FACILE', 'EASY', 'FÁCIL', 'FACILE', 'LEICHT'),
  medium: l('MEDIO', 'MEDIUM', 'MEDIO', 'MOYEN', 'MITTEL'),
  hard: l('DIFFICILE', 'HARD', 'DIFÍCIL', 'DIFFICILE', 'SCHWER'),
} as const;
