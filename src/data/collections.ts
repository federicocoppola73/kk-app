/** Raccolta figurine "L'undici": personaggi inventati, nessun riferimento a calciatori reali. */
export type Rarity = 'common' | 'rare' | 'legendary';
export type Card = { id: string; number: number; name: string; rarity: Rarity; image: number };

export const DUPLICATE_XP: Record<Rarity, number> = { common: 5, rare: 10, legendary: 25 };
export const DROP_WEIGHT: Record<Rarity, number> = { common: 10, rare: 6, legendary: 3 };
/** Dopo questo numero di doppioni di fila, la figurina successiva è sicuramente nuova. */
export const MAX_DUPLICATES_IN_A_ROW = 3;

export const UNDICI: Card[] = [
  { id: 'c01', number: 1, name: 'Gino Saracinesca', rarity: 'rare', image: require('../../assets/cards/undici-01.jpg') },
  { id: 'c02', number: 2, name: 'Rino Stantuffo', rarity: 'common', image: require('../../assets/cards/undici-02.jpg') },
  { id: 'c03', number: 3, name: 'Lillo Sgroppata', rarity: 'common', image: require('../../assets/cards/undici-03.jpg') },
  { id: 'c04', number: 4, name: 'Osvaldo Compasso', rarity: 'rare', image: require('../../assets/cards/undici-04.jpg') },
  { id: 'c05', number: 5, name: 'Bruno Muraglia', rarity: 'common', image: require('../../assets/cards/undici-05.jpg') },
  { id: 'c06', number: 6, name: 'Ettore Catenaccio', rarity: 'common', image: require('../../assets/cards/undici-06.jpg') },
  { id: 'c07', number: 7, name: 'Tito Saetta', rarity: 'rare', image: require('../../assets/cards/undici-07.jpg') },
  { id: 'c08', number: 8, name: 'Pino Polmone', rarity: 'common', image: require('../../assets/cards/undici-08.jpg') },
  { id: 'c09', number: 9, name: 'Rocco Cannonata', rarity: 'legendary', image: require('../../assets/cards/undici-09.jpg') },
  { id: 'c10', number: 10, name: 'Fausto Magia', rarity: 'legendary', image: require('../../assets/cards/undici-10.jpg') },
  { id: 'c11', number: 11, name: 'Nico Dribbling', rarity: 'common', image: require('../../assets/cards/undici-11.jpg') },
];
