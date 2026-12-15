/** Badge da sbloccare e condividere. Gli ID sono gli stessi di firestore.rules (users/{uid}/badges/{id}). */
export const BADGE_IDS = ['kickoff', 'streak7', 'sharpshooter', 'duelist', 'collector', 'mister'] as const;
export type BadgeId = (typeof BADGE_IDS)[number];
export type BadgeTier = 'bronze' | 'silver' | 'gold';

export type BadgeDef = { id: BadgeId; tier: BadgeTier; image: number };

export const BADGES: BadgeDef[] = [
  { id: 'kickoff', tier: 'bronze', image: require('../../assets/ui/badges/badge_kickoff.png') },
  { id: 'streak7', tier: 'silver', image: require('../../assets/ui/badges/badge_streak7.png') },
  { id: 'sharpshooter', tier: 'gold', image: require('../../assets/ui/badges/badge_sharpshooter.png') },
  { id: 'duelist', tier: 'silver', image: require('../../assets/ui/badges/badge_duelist.png') },
  { id: 'collector', tier: 'gold', image: require('../../assets/ui/badges/badge_collector.png') },
  { id: 'mister', tier: 'gold', image: require('../../assets/ui/badges/badge_mister.png') },
];

export const BADGE_LOCKED_IMAGE: number = require('../../assets/ui/badges/badge_locked.png');

/** Soglie dei traguardi. */
export const DUELS_TO_WIN = 5;
export const COACH_ROUNDS_TO_PLAY = 5;
export const STREAK_DAYS = 7;

/**
 * Indirizzo inserito nel messaggio di condivisione.
 * DA SOSTITUIRE con la pagina di download (o i link agli store) quando saranno disponibili.
 */
export const SHARE_URL = 'https://fcdeveloperapps.github.io/kitkick/';

export const badgeById = (id: BadgeId): BadgeDef => BADGES.find((badge) => badge.id === id) ?? BADGES[0];
