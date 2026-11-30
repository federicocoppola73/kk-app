export type DailyFact = {
  id: string;
  category: 'world-cup' | 'club' | 'players' | 'matches';
  eventDate: string;
  title: string;
  description: string;
  sourceUrl: string;
  imageUrl?: string;
};

// Initial curated set. Every statement links to an official FIFA or UEFA historical record.
export const DAILY_FACTS: DailyFact[] = [
  {
    id: 'maracanazo-1950',
    category: 'world-cup',
    eventDate: '1950-07-16',
    title: 'Il Maracanazo: l’Uruguay gela Rio',
    description: 'Nel match decisivo del Mondiale 1950, l’Uruguay rimontò il Brasile e vinse 2-1 al Maracanã: Schiaffino pareggiò e Ghiggia firmò il gol decisivo.',
    sourceUrl: 'https://www.fifa.com/it/tournaments/mens/worldcup/articles/uruguay-brasile-1950-maracanazo',
  },
  {
    id: 'brazil-first-title-1958',
    category: 'world-cup',
    eventDate: '1958-06-29',
    title: 'Pelé, 17 anni, conquista il mondo',
    description: 'Il Brasile batté la Svezia 5-2 nella finale del 1958. Pelé, appena diciassettenne, segnò due gol e contribuì al primo titolo mondiale brasiliano.',
    sourceUrl: 'https://www.fifa.com/pt/tournaments/mens/worldcup/articles/brasil-suecia-final-copa-1958',
  },
  {
    id: 'england-world-cup-1966',
    category: 'world-cup',
    eventDate: '1966-07-30',
    title: 'La notte di Wembley e la tripletta di Hurst',
    description: 'L’Inghilterra vinse il suo primo Mondiale battendo la Germania Ovest 4-2 dopo i tempi supplementari. Geoff Hurst realizzò una tripletta, la prima in una finale mondiale.',
    sourceUrl: 'https://www.fifa.com/it/articles/le-pietre-miliari-a-due-zeri-della-coppa-del-mondo-fifa',
  },
  {
    id: 'brazil-italy-1970',
    category: 'world-cup',
    eventDate: '1970-06-21',
    title: 'Il Brasile del 1970 entra nella leggenda',
    description: 'Pelé, Gérson, Jairzinho e Carlos Alberto segnarono nella vittoria per 4-1 sull’Italia. Con il terzo titolo, il Brasile conquistò definitivamente il Trofeo Jules Rimet.',
    sourceUrl: 'https://www.fifa.com/pt/tournaments/mens/worldcup/articles/brasil-italia-final-copa-mundo-1970',
  },
  {
    id: 'man-utd-bayern-1999',
    category: 'matches',
    eventDate: '1999-05-26',
    title: 'Due gol nel recupero: la rimonta del Manchester United',
    description: 'Sotto 1-0 contro il Bayern nella finale di Champions League, il Manchester United segnò con Sheringham e Solskjær nei minuti di recupero e vinse 2-1.',
    sourceUrl: 'https://www.uefa.com/uefachampionsleague/news/0161-0e6a261d85bb-05dbbb7741b5-1000--united-super-subs-floor-bayern-at-the-death/',
  },
  {
    id: 'greece-euro-2004',
    category: 'matches',
    eventDate: '2004-07-04',
    title: 'La Grecia sorprende l’Europa',
    description: 'Considerata una grande outsider, la Grecia batté i padroni di casa del Portogallo 1-0 nella finale di EURO 2004. Decisivo il colpo di testa di Angelos Charisteas.',
    sourceUrl: 'https://www.uefa.com/uefaeuro/history/news/0254-0d7b673abd33-d04e3bb2cd62-1000/',
    imageUrl: 'https://editorial.uefa.com/resources/0289-19e9631ad068-4d6a42633b31-1000/format/wide1/portugal_v_greece_-_european_championship_final_2004.jpeg?imwidth=158',
  },
  {
    id: 'spain-world-cup-2010',
    category: 'world-cup',
    eventDate: '2010-07-11',
    title: 'La Spagna sale per la prima volta sul tetto del mondo',
    description: 'A quattro minuti dalla fine dei supplementari, Andrés Iniesta segnò contro i Paesi Bassi e regalò alla Spagna il suo primo titolo mondiale.',
    sourceUrl: 'https://inside.fifa.com/en/tournaments/mens/worldcup/qatar2022/news/the-finals-that-made-history',
  },
];
