/** Raccolte di figurine: personaggi inventati, bandiere e tornei di fantasia. Nessun marchio reale. */
export type Rarity = 'common' | 'rare' | 'legendary';
export type AlbumId = 'undici' | 'paesi' | 'tornei';
export type Card = { id: string; number: number; name: string; rarity: Rarity; image: number; albumId: AlbumId };
export type Album = { id: AlbumId; cards: Card[] };

export const DUPLICATE_XP: Record<Rarity, number> = { common: 5, rare: 10, legendary: 25 };
export const DROP_WEIGHT: Record<Rarity, number> = { common: 10, rare: 6, legendary: 3 };
/** Dopo questo numero di doppioni di fila, la figurina successiva è sicuramente nuova. */
export const MAX_DUPLICATES_IN_A_ROW = 3;

const make = (albumId: AlbumId, prefix: string, rows: [string, Rarity, number][]): Card[] =>
  rows.map(([name, rarity, image], index) => ({ id: `${prefix}${String(index + 1).padStart(2, '0')}`, number: index + 1, name, rarity, image, albumId }));

const undici = make('undici', 'c', [
  ['Gino Saracinesca', 'rare', require('../../assets/cards/undici-01.jpg')],
  ['Rino Stantuffo', 'common', require('../../assets/cards/undici-02.jpg')],
  ['Lillo Sgroppata', 'common', require('../../assets/cards/undici-03.jpg')],
  ['Osvaldo Compasso', 'rare', require('../../assets/cards/undici-04.jpg')],
  ['Bruno Muraglia', 'common', require('../../assets/cards/undici-05.jpg')],
  ['Ettore Catenaccio', 'common', require('../../assets/cards/undici-06.jpg')],
  ['Tito Saetta', 'rare', require('../../assets/cards/undici-07.jpg')],
  ['Pino Polmone', 'common', require('../../assets/cards/undici-08.jpg')],
  ['Rocco Cannonata', 'legendary', require('../../assets/cards/undici-09.jpg')],
  ['Fausto Magia', 'legendary', require('../../assets/cards/undici-10.jpg')],
  ['Nico Dribbling', 'common', require('../../assets/cards/undici-11.jpg')],
]);

/** Stelle sulla figurina = Mondiali vinti (aggiornate al Mondiale 2026). */
const paesi = make('paesi', 'p', [
  ['Brasile', 'legendary', require('../../assets/cards/paesi-01.jpg')],
  ['Italia', 'legendary', require('../../assets/cards/paesi-02.jpg')],
  ['Germania', 'legendary', require('../../assets/cards/paesi-03.jpg')],
  ['Argentina', 'rare', require('../../assets/cards/paesi-04.jpg')],
  ['Francia', 'rare', require('../../assets/cards/paesi-05.jpg')],
  ['Uruguay', 'rare', require('../../assets/cards/paesi-06.jpg')],
  ['Spagna', 'rare', require('../../assets/cards/paesi-07.jpg')],
  ['Inghilterra', 'common', require('../../assets/cards/paesi-08.jpg')],
  ['Olanda', 'common', require('../../assets/cards/paesi-09.jpg')],
  ['Messico', 'common', require('../../assets/cards/paesi-10.jpg')],
]);

/** Tornei di fantasia: nomi e trofei inventati, nessun torneo reale. */
const tornei = make('tornei', 't', [
  ['Coppa delle Stelle', 'legendary', require('../../assets/cards/tornei-01.jpg')],
  ['Trofeo dei Due Mari', 'rare', require('../../assets/cards/tornei-02.jpg')],
  ['Supercoppa del Fulmine', 'rare', require('../../assets/cards/tornei-03.jpg')],
  ['Torneo delle Isole', 'common', require('../../assets/cards/tornei-04.jpg')],
  ['Trofeo dell’Acquazzone', 'common', require('../../assets/cards/tornei-05.jpg')],
  ['Torneo dei Campanili', 'common', require('../../assets/cards/tornei-06.jpg')],
  ['Coppa dei Giganti', 'rare', require('../../assets/cards/tornei-07.jpg')],
  ['Coppa della Luna', 'legendary', require('../../assets/cards/tornei-08.jpg')],
  ['Trofeo Ghiacciaio', 'common', require('../../assets/cards/tornei-09.jpg')],
  ['Tricolore di Quartiere', 'common', require('../../assets/cards/tornei-10.jpg')],
]);

/** Gli album entrano nell'estrazione giornaliera solo se elencati qui. */
export const ALBUMS: Album[] = [
  { id: 'undici', cards: undici },
  { id: 'paesi', cards: paesi },
  { id: 'tornei', cards: tornei },
];
export const UNDICI = undici;
export const TOTAL_CARDS = ALBUMS.reduce((sum, album) => sum + album.cards.length, 0);
export const getAlbum = (id: AlbumId): Album => ALBUMS.find((album) => album.id === id) ?? ALBUMS[0];

/** Avatar del profilo: uno per ogni album completato. 'none' = iniziale del nickname. */
export type AvatarChoice = 'none' | AlbumId;
export const AVATAR_IMAGES: Record<AlbumId, number> = {
  undici: require('../../assets/cards/maglia-undici.png'),
  paesi: require('../../assets/cards/avatar-paesi.png'),
  tornei: require('../../assets/cards/avatar-tornei.png'),
};
