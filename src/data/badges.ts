/**
 * Badge da sbloccare e condividere. Gli ID sono gli stessi di firestore.rules (users/{uid}/badges/{id}).
 * - Badge SINGOLI (thresholds = null): si sbloccano una volta, immagine oro, nessuna scritta del livello.
 * - Badge A LIVELLI: bronzo, argento, oro; thresholds[i] è il traguardo del livello i + 1.
 */
export const BADGE_IDS = ['kickoff', 'streak7', 'sharpshooter', 'duelist', 'collector', 'mister'] as const;
export type BadgeId = (typeof BADGE_IDS)[number];
export type BadgeTier = 'bronze' | 'silver' | 'gold';
export const TIERS: BadgeTier[] = ['bronze', 'silver', 'gold'];
export const TIER_COLORS: Record<BadgeTier, string> = { bronze: '#C98A4B', silver: '#C7CED6', gold: '#FFD21F' };

export type BadgeDef = {
  id: BadgeId;
  /** Traguardi per livello (3 valori), oppure null per i badge singoli. */
  thresholds: number[] | null;
  /** Un'immagine per livello (1 per i badge singoli, 3 per quelli a livelli). */
  images: number[];
};

export const BADGES: BadgeDef[] = [
  { id: 'kickoff', thresholds: null, images: [require('../../assets/ui/badges/badge_kickoff.png')] },
  { id: 'streak7', thresholds: null, images: [require('../../assets/ui/badges/badge_streak7.png')] },
  {
    id: 'sharpshooter', thresholds: [1, 5, 15],
    images: [require('../../assets/ui/badges/badge_sharpshooter_bronze.png'), require('../../assets/ui/badges/badge_sharpshooter_silver.png'), require('../../assets/ui/badges/badge_sharpshooter_gold.png')],
  },
  {
    id: 'duelist', thresholds: [5, 15, 30],
    images: [require('../../assets/ui/badges/badge_duelist_bronze.png'), require('../../assets/ui/badges/badge_duelist_silver.png'), require('../../assets/ui/badges/badge_duelist_gold.png')],
  },
  {
    id: 'collector', thresholds: [1, 2, 3],
    images: [require('../../assets/ui/badges/badge_collector_bronze.png'), require('../../assets/ui/badges/badge_collector_silver.png'), require('../../assets/ui/badges/badge_collector_gold.png')],
  },
  {
    id: 'mister', thresholds: [5, 20, 50],
    images: [require('../../assets/ui/badges/badge_mister_bronze.png'), require('../../assets/ui/badges/badge_mister_silver.png'), require('../../assets/ui/badges/badge_mister_gold.png')],
  },
];

export const BADGE_LOCKED_IMAGE: number = require('../../assets/ui/badges/badge_locked.png');

/** Un badge appena sbloccato o salito di livello (level = 1 per i badge singoli). */
export type BadgeUnlock = { id: BadgeId; level: number };

/** Giorni di fila del premio giornaliero per il badge "Serie di 7". */
export const STREAK_DAYS = 7;

/**
 * Indirizzo inserito nel messaggio di condivisione.
 * DA SOSTITUIRE con la pagina di download (o i link agli store) quando saranno disponibili.
 */
export const SHARE_URL = 'https://fcdeveloperapps.github.io/kitkick/';

export const badgeById = (id: BadgeId): BadgeDef => BADGES.find((badge) => badge.id === id) ?? BADGES[0];
export const isLeveled = (badge: BadgeDef): boolean => badge.thresholds !== null;
export const maxLevel = (badge: BadgeDef): number => badge.images.length;
const clampLevel = (badge: BadgeDef, level: number): number => Math.max(1, Math.min(maxLevel(badge), Math.floor(level) || 1));

export const badgeImage = (badge: BadgeDef, level: number): number => badge.images[clampLevel(badge, level) - 1];
/** Livello bronzo/argento/oro, oppure null per i badge singoli (nessuna scritta). */
export const badgeTier = (badge: BadgeDef, level: number): BadgeTier | null => (isLeveled(badge) ? TIERS[clampLevel(badge, level) - 1] : null);
/** Traguardo del livello indicato (null per i badge singoli). */
export const badgeGoal = (badge: BadgeDef, level: number): number | null => (badge.thresholds ? badge.thresholds[clampLevel(badge, level) - 1] : null);
/** Quanti livelli (0..3) corrispondono a un conteggio. */
export const levelForCount = (badge: BadgeDef, count: number): number => (badge.thresholds ? badge.thresholds.filter((goal) => count >= goal).length : count > 0 ? 1 : 0);
