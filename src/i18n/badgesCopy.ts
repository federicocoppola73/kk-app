import type { SupportedLocale } from './locales';
import { badgeById, badgeGoal, badgeTier, type BadgeId, type BadgeTier } from '../data/badges';

type Copy = {
  back: string;
  title: string;
  subtitle: string;
  open: string;
  share: string;
  close: string;
  unlockedTitle: string;
  locked: string;
  unlockedBy: string;
  challenge: string;
  invite: string;
  shareMessage: string;
  error: string;
  tiers: Record<BadgeTier, string>;
  badges: Record<BadgeId, { name: string; description: string }>;
};

const it: Copy = {
  back: 'INDIETRO', title: 'I TUOI BADGE', subtitle: 'Sblocca, mostra, condividi.', open: 'I MIEI BADGE', share: 'CONDIVIDI', close: 'CONTINUA',
  unlockedTitle: 'NUOVO BADGE!', locked: 'DA SBLOCCARE', unlockedBy: '{name} ha sbloccato', challenge: 'Riesci a fare meglio?',
  invite: 'Sfida i tuoi amici su Kit & Kick. Scarica l’app e batti il mio punteggio.',
  shareMessage: 'Ho sbloccato il badge {badge} su Kit & Kick! {link}',
  error: 'Impossibile caricare i badge. Riprova più tardi.',
  tiers: { bronze: 'Bronzo', silver: 'Argento', gold: 'Oro' },
  badges: {
    kickoff: { name: 'Fischio d’inizio', description: 'Completa il tuo primo quiz.' },
    streak7: { name: 'Serie di 7', description: 'Gioca 7 giorni di fila.' },
    sharpshooter: { name: 'Cecchino', description: 'Round da 10 su 10: {n}.' },
    duelist: { name: 'Duellante', description: 'Duelli head to head vinti: {n}.' },
    collector: { name: 'Collezionista', description: 'Album di figurine completati: {n}.' },
    mister: { name: 'Mister', description: 'Round di Coach Path completati: {n}.' },
    scout: { name: 'Osservatore', description: 'Round di Player ID completati: {n}.' },
    president: { name: 'Presidente', description: 'Round di Club ID completati: {n}.' },
    groundhopper: { name: 'Cacciatore di stadi', description: 'Round di Stadium ID completati: {n}.' },
    detective: { name: 'Detective', description: 'Round di Career Path completati: {n}.' },
    cupking: { name: 'Re delle coppe', description: 'Round di Cup ID completati: {n}.' },
    timekeeper: { name: 'Cronometrista', description: 'Round di Chrono Player completati: {n}.' },
    historian: { name: 'Storico', description: 'Round di Chrono Club & Stadium completati: {n}.' },
    weekendpodium: { name: 'Podio del weekend', description: 'Tornei del weekend chiusi nei primi 3 posti: {n}.' },
    weekpodium: { name: 'Podio della settimana', description: 'Tornei settimanali chiusi nei primi 3 posti: {n}.' },
  },
};

const en: Copy = {
  back: 'BACK', title: 'YOUR BADGES', subtitle: 'Unlock, show off, share.', open: 'MY BADGES', share: 'SHARE', close: 'CONTINUE',
  unlockedTitle: 'NEW BADGE!', locked: 'LOCKED', unlockedBy: '{name} unlocked', challenge: 'Can you beat that?',
  invite: 'Challenge your friends on Kit & Kick. Download the app and beat my score.',
  shareMessage: 'I unlocked the {badge} badge on Kit & Kick! {link}',
  error: 'Unable to load your badges. Try again later.',
  tiers: { bronze: 'Bronze', silver: 'Silver', gold: 'Gold' },
  badges: {
    kickoff: { name: 'Kick-off', description: 'Complete your first quiz.' },
    streak7: { name: '7-Day Streak', description: 'Play 7 days in a row.' },
    sharpshooter: { name: 'Sharpshooter', description: 'Perfect 10/10 rounds: {n}.' },
    duelist: { name: 'Duelist', description: 'Head-to-head duels won: {n}.' },
    collector: { name: 'Collector', description: 'Sticker albums completed: {n}.' },
    mister: { name: 'Head Coach', description: 'Coach Path rounds completed: {n}.' },
    scout: { name: 'Scout', description: 'Player ID rounds completed: {n}.' },
    president: { name: 'Chairman', description: 'Club ID rounds completed: {n}.' },
    groundhopper: { name: 'Groundhopper', description: 'Stadium ID rounds completed: {n}.' },
    detective: { name: 'Detective', description: 'Career Path rounds completed: {n}.' },
    cupking: { name: 'Cup King', description: 'Cup ID rounds completed: {n}.' },
    timekeeper: { name: 'Timekeeper', description: 'Chrono Player rounds completed: {n}.' },
    historian: { name: 'Historian', description: 'Chrono Club & Stadium rounds completed: {n}.' },
    weekendpodium: { name: 'Weekend Podium', description: 'Weekend tournaments finished in the top 3: {n}.' },
    weekpodium: { name: 'Weekly Podium', description: 'Weekly tournaments finished in the top 3: {n}.' },
  },
};

const es: Copy = {
  back: 'VOLVER', title: 'TUS INSIGNIAS', subtitle: 'Desbloquea, presume, comparte.', open: 'MIS INSIGNIAS', share: 'COMPARTIR', close: 'CONTINUAR',
  unlockedTitle: '¡NUEVA INSIGNIA!', locked: 'BLOQUEADA', unlockedBy: '{name} ha desbloqueado', challenge: '¿Puedes superarlo?',
  invite: 'Reta a tus amigos en Kit & Kick. Descarga la app y supera mi puntuación.',
  shareMessage: '¡He desbloqueado la insignia {badge} en Kit & Kick! {link}',
  error: 'No se pudieron cargar las insignias. Inténtalo más tarde.',
  tiers: { bronze: 'Bronce', silver: 'Plata', gold: 'Oro' },
  badges: {
    kickoff: { name: 'Pitido inicial', description: 'Completa tu primer quiz.' },
    streak7: { name: 'Racha de 7', description: 'Juega 7 días seguidos.' },
    sharpshooter: { name: 'Francotirador', description: 'Rondas de 10 de 10: {n}.' },
    duelist: { name: 'Duelista', description: 'Duelos cara a cara ganados: {n}.' },
    collector: { name: 'Coleccionista', description: 'Álbumes de cromos completados: {n}.' },
    mister: { name: 'Entrenador', description: 'Rondas de Coach Path completadas: {n}.' },
    scout: { name: 'Ojeador', description: 'Rondas de Player ID completadas: {n}.' },
    president: { name: 'Presidente', description: 'Rondas de Club ID completadas: {n}.' },
    groundhopper: { name: 'Cazaestadios', description: 'Rondas de Stadium ID completadas: {n}.' },
    detective: { name: 'Detective', description: 'Rondas de Career Path completadas: {n}.' },
    cupking: { name: 'Rey de copas', description: 'Rondas de Cup ID completadas: {n}.' },
    timekeeper: { name: 'Cronometrador', description: 'Rondas de Chrono Player completadas: {n}.' },
    historian: { name: 'Historiador', description: 'Rondas de Chrono Club & Stadium completadas: {n}.' },
    weekendpodium: { name: 'Podio del finde', description: 'Torneos de fin de semana terminados en el top 3: {n}.' },
    weekpodium: { name: 'Podio semanal', description: 'Torneos semanales terminados en el top 3: {n}.' },
  },
};

const fr: Copy = {
  back: 'RETOUR', title: 'TES BADGES', subtitle: 'Débloque, montre, partage.', open: 'MES BADGES', share: 'PARTAGER', close: 'CONTINUER',
  unlockedTitle: 'NOUVEAU BADGE !', locked: 'VERROUILLÉ', unlockedBy: '{name} a débloqué', challenge: 'Fais-tu mieux ?',
  invite: 'Défie tes amis sur Kit & Kick. Télécharge l’app et bats mon score.',
  shareMessage: 'J’ai débloqué le badge {badge} sur Kit & Kick ! {link}',
  error: 'Impossible de charger les badges. Réessaie plus tard.',
  tiers: { bronze: 'Bronze', silver: 'Argent', gold: 'Or' },
  badges: {
    kickoff: { name: 'Coup d’envoi', description: 'Termine ton premier quiz.' },
    streak7: { name: 'Série de 7', description: 'Joue 7 jours d’affilée.' },
    sharpshooter: { name: 'Tireur d’élite', description: 'Manches à 10 sur 10 : {n}.' },
    duelist: { name: 'Duelliste', description: 'Duels en face à face gagnés : {n}.' },
    collector: { name: 'Collectionneur', description: 'Albums de vignettes complétés : {n}.' },
    mister: { name: 'Entraîneur', description: 'Manches de Coach Path terminées : {n}.' },
    scout: { name: 'Recruteur', description: 'Manches de Player ID terminées : {n}.' },
    president: { name: 'Président', description: 'Manches de Club ID terminées : {n}.' },
    groundhopper: { name: 'Chasseur de stades', description: 'Manches de Stadium ID terminées : {n}.' },
    detective: { name: 'Détective', description: 'Manches de Career Path terminées : {n}.' },
    cupking: { name: 'Roi des coupes', description: 'Manches de Cup ID terminées : {n}.' },
    timekeeper: { name: 'Chronométreur', description: 'Manches de Chrono Player terminées : {n}.' },
    historian: { name: 'Historien', description: 'Manches de Chrono Club & Stadium terminées : {n}.' },
    weekendpodium: { name: 'Podium du week-end', description: 'Tournois du week-end terminés dans le top 3 : {n}.' },
    weekpodium: { name: 'Podium de la semaine', description: 'Tournois de la semaine terminés dans le top 3 : {n}.' },
  },
};

const de: Copy = {
  back: 'ZURÜCK', title: 'DEINE ABZEICHEN', subtitle: 'Freischalten, zeigen, teilen.', open: 'MEINE ABZEICHEN', share: 'TEILEN', close: 'WEITER',
  unlockedTitle: 'NEUES ABZEICHEN!', locked: 'GESPERRT', unlockedBy: '{name} hat freigeschaltet', challenge: 'Schaffst du das besser?',
  invite: 'Fordere deine Freunde auf Kit & Kick heraus. Lade die App herunter und schlag meinen Punktestand.',
  shareMessage: 'Ich habe das Abzeichen {badge} auf Kit & Kick freigeschaltet! {link}',
  error: 'Abzeichen konnten nicht geladen werden. Bitte später erneut versuchen.',
  tiers: { bronze: 'Bronze', silver: 'Silber', gold: 'Gold' },
  badges: {
    kickoff: { name: 'Anpfiff', description: 'Schließe dein erstes Quiz ab.' },
    streak7: { name: '7er-Serie', description: 'Spiele 7 Tage in Folge.' },
    sharpshooter: { name: 'Scharfschütze', description: 'Runden mit 10 von 10: {n}.' },
    duelist: { name: 'Duellant', description: 'Gewonnene Direktduelle: {n}.' },
    collector: { name: 'Sammler', description: 'Vervollständigte Sammelalben: {n}.' },
    mister: { name: 'Cheftrainer', description: 'Abgeschlossene Coach-Path-Runden: {n}.' },
    scout: { name: 'Scout', description: 'Abgeschlossene Player ID-Runden: {n}.' },
    president: { name: 'Präsident', description: 'Abgeschlossene Club ID-Runden: {n}.' },
    groundhopper: { name: 'Stadionjäger', description: 'Abgeschlossene Stadium ID-Runden: {n}.' },
    detective: { name: 'Detektiv', description: 'Abgeschlossene Career Path-Runden: {n}.' },
    cupking: { name: 'Pokalkönig', description: 'Abgeschlossene Cup ID-Runden: {n}.' },
    timekeeper: { name: 'Zeitnehmer', description: 'Abgeschlossene Chrono-Player-Runden: {n}.' },
    historian: { name: 'Historiker', description: 'Abgeschlossene Chrono-Club-&-Stadium-Runden: {n}.' },
    weekendpodium: { name: 'Wochenend-Podium', description: 'Wochenendturniere in den Top 3 beendet: {n}.' },
    weekpodium: { name: 'Wochen-Podium', description: 'Wochenturniere in den Top 3 beendet: {n}.' },
  },
};

const copies = { it, en, es, fr, de };

export const badgesCopy = (locale: SupportedLocale) => copies[locale];

/** Testo del traguardo: per i badge a livelli il {n} diventa il numero del livello indicato. */
export const badgeDescription = (locale: SupportedLocale, id: BadgeId, level: number): string => {
  const goal = badgeGoal(badgeById(id), level);
  return copies[locale].badges[id].description.replace('{n}', goal === null ? '' : String(goal));
};

/** Scritta del livello (Bronzo/Argento/Oro), oppure null per i badge singoli. */
export const badgeTierLabel = (locale: SupportedLocale, id: BadgeId, level: number): string | null => {
  const tier = badgeTier(badgeById(id), level);
  return tier ? copies[locale].tiers[tier] : null;
};
