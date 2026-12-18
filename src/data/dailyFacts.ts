export type DailyFact = {
  id: string;
  category: 'world-cup' | 'club' | 'players' | 'matches';
  eventDate: string;
  title: string;
  titleEn: string;
  description: string;
  descriptionEn: string;
  sourceUrl: string;
  imageUrl?: string;
};

// Mirrored from kk-data/history/daily-facts.json. Keep this runtime copy in sync until a content import pipeline exists.
// Every statement links to an official FIFA or UEFA historical record.
export const DAILY_FACTS: DailyFact[] = [
  {
    id: 'maracanazo-1950', category: 'world-cup', eventDate: '1950-07-16',
    title: 'Il Maracanazo: l’Uruguay gela Rio', titleEn: 'The Maracanazo: Uruguay silences Rio',
    description: 'Nel match decisivo del Mondiale 1950, l’Uruguay rimontò il Brasile e vinse 2-1 al Maracanã: Schiaffino pareggiò e Ghiggia firmò il gol decisivo.',
    descriptionEn: 'In the decisive match of the 1950 World Cup, Uruguay came from behind to beat Brazil 2-1 at the Maracanã. Schiaffino equalised before Ghiggia scored the winner.',
    sourceUrl: 'https://www.fifa.com/it/tournaments/mens/worldcup/articles/uruguay-brasile-1950-maracanazo',
  },
  {
    id: 'brazil-first-title-1958', category: 'world-cup', eventDate: '1958-06-29',
    title: 'Pelé, 17 anni, conquista il mondo', titleEn: '17-year-old Pelé conquers the world',
    description: 'Il Brasile batté la Svezia 5-2 nella finale del 1958. Pelé, appena diciassettenne, segnò due gol e contribuì al primo titolo mondiale brasiliano.',
    descriptionEn: 'Brazil beat Sweden 5-2 in the 1958 final. A 17-year-old Pelé scored twice as Brazil claimed its first FIFA World Cup title.',
    sourceUrl: 'https://www.fifa.com/pt/tournaments/mens/worldcup/articles/brasil-suecia-final-copa-1958',
  },
  {
    id: 'england-world-cup-1966', category: 'world-cup', eventDate: '1966-07-30',
    title: 'La notte di Wembley e la tripletta di Hurst', titleEn: 'Wembley night and Hurst’s hat-trick',
    description: 'L’Inghilterra vinse il suo primo Mondiale battendo la Germania Ovest 4-2 dopo i tempi supplementari. Geoff Hurst realizzò una tripletta, la prima in una finale mondiale.',
    descriptionEn: 'England won its first World Cup by beating West Germany 4-2 after extra time. Geoff Hurst scored a hat-trick, the first ever in a World Cup final.',
    sourceUrl: 'https://www.fifa.com/it/articles/le-pietre-miliari-a-due-zeri-della-coppa-del-mondo-fifa',
  },
  {
    id: 'brazil-italy-1970', category: 'world-cup', eventDate: '1970-06-21',
    title: 'Il Brasile del 1970 entra nella leggenda', titleEn: 'Brazil 1970 becomes football legend',
    description: 'Pelé, Gérson, Jairzinho e Carlos Alberto segnarono nella vittoria per 4-1 sull’Italia. Con il terzo titolo, il Brasile conquistò definitivamente il Trofeo Jules Rimet.',
    descriptionEn: 'Pelé, Gérson, Jairzinho and Carlos Alberto scored in Brazil’s 4-1 win over Italy. With its third title, Brazil earned permanent possession of the Jules Rimet Trophy.',
    sourceUrl: 'https://www.fifa.com/pt/tournaments/mens/worldcup/articles/brasil-italia-final-copa-mundo-1970',
  },
  {
    id: 'man-utd-bayern-1999', category: 'matches', eventDate: '1999-05-26',
    title: 'Due gol nel recupero: la rimonta del Manchester United', titleEn: 'Two stoppage-time goals: United’s comeback',
    description: 'Sotto 1-0 contro il Bayern nella finale di Champions League, il Manchester United segnò con Sheringham e Solskjær nei minuti di recupero e vinse 2-1.',
    descriptionEn: 'Trailing Bayern 1-0 in the Champions League final, Manchester United scored through Sheringham and Solskjær in stoppage time to win 2-1.',
    sourceUrl: 'https://www.uefa.com/uefachampionsleague/news/0161-0e6a261d85bb-05dbbb7741b5-1000--united-super-subs-floor-bayern-at-the-death/',
  },
  {
    id: 'greece-euro-2004', category: 'matches', eventDate: '2004-07-04',
    title: 'La Grecia sorprende l’Europa', titleEn: 'Greece shocks Europe',
    description: 'Considerata una grande outsider, la Grecia batté i padroni di casa del Portogallo 1-0 nella finale di EURO 2004. Decisivo il colpo di testa di Angelos Charisteas.',
    descriptionEn: 'Rank outsiders, Greece beat hosts Portugal 1-0 in the UEFA EURO 2004 final. Angelos Charisteas scored the decisive header.',
    sourceUrl: 'https://www.uefa.com/uefaeuro/history/news/0254-0d7b673abd33-d04e3bb2cd62-1000/',
  },
  {
    id: 'spain-world-cup-2010', category: 'world-cup', eventDate: '2010-07-11',
    title: 'La Spagna sale per la prima volta sul tetto del mondo', titleEn: 'Spain reaches the top of world football for the first time',
    description: 'A quattro minuti dalla fine dei supplementari, Andrés Iniesta segnò contro i Paesi Bassi e regalò alla Spagna il suo primo titolo mondiale.',
    descriptionEn: 'With four minutes of extra time remaining, Andrés Iniesta scored against the Netherlands to give Spain its first World Cup title.',
    sourceUrl: 'https://inside.fifa.com/en/tournaments/mens/worldcup/qatar2022/news/the-finals-that-made-history',
  },
  {
    id: 'sheffield-fc-1857', category: 'club', eventDate: '1857-10-24',
    title: 'Nasce il club più antico del mondo', titleEn: 'The world’s oldest club is founded',
    description: 'Il 24 ottobre 1857 viene fondato lo Sheffield FC, considerato il club di calcio più antico del mondo ancora in attività.',
    descriptionEn: 'On 24 October 1857 Sheffield FC is founded, regarded as the oldest football club in the world still in existence.',
    sourceUrl: 'https://en.wikipedia.org/wiki/Sheffield_F.C.',
  },
  {
    id: 'real-eintracht-1960', category: 'matches', eventDate: '1960-05-18',
    title: 'Real Madrid-Eintracht 7-3', titleEn: 'Real Madrid 7, Eintracht 3',
    description: 'Il 18 maggio 1960, a Glasgow, il Real Madrid vince la quinta Coppa dei Campioni di fila battendo 7-3 l’Eintracht Francoforte: Di Stéfano ne segna tre, Puskás quattro.',
    descriptionEn: 'On 18 May 1960 in Glasgow Real Madrid win a fifth straight European Cup, beating Eintracht Frankfurt 7-3: Di Stéfano scores three, Puskás four.',
    sourceUrl: 'https://en.wikipedia.org/wiki/1960_European_Cup_final',
  },
  {
    id: 'celtic-lisbon-1967', category: 'matches', eventDate: '1967-05-25',
    title: 'I Lisbon Lions', titleEn: 'The Lisbon Lions',
    description: 'Il 25 maggio 1967 il Celtic batte 2-1 l’Inter a Lisbona e diventa la prima squadra britannica a vincere la Coppa dei Campioni, con una rosa nata tutta a pochi chilometri da Glasgow.',
    descriptionEn: 'On 25 May 1967 Celtic beat Inter 2-1 in Lisbon and become the first British team to win the European Cup, with a squad born within about 30 miles of Glasgow.',
    sourceUrl: 'https://en.wikipedia.org/wiki/1967_European_Cup_final',
  },
  {
    id: 'man-utd-wembley-1968', category: 'matches', eventDate: '1968-05-29',
    title: 'Il Manchester United a Wembley', titleEn: 'Manchester United at Wembley',
    description: 'Il 29 maggio 1968 il Manchester United batte 4-1 il Benfica ai supplementari a Wembley e vince la sua prima Coppa dei Campioni, dieci anni dopo la tragedia di Monaco.',
    descriptionEn: 'On 29 May 1968 Manchester United beat Benfica 4-1 after extra time at Wembley and win their first European Cup, ten years after the Munich air disaster.',
    sourceUrl: 'https://en.wikipedia.org/wiki/1968_European_Cup_final',
  },
  {
    id: 'napoli-scudetto-1987', category: 'club', eventDate: '1987-05-10',
    title: 'Il primo scudetto del Napoli', titleEn: 'Napoli’s first league title',
    description: 'Il 10 maggio 1987 il Napoli di Maradona conquista il suo primo scudetto, che il club e la città aspettavano da sessant’anni.',
    descriptionEn: 'On 10 May 1987 Maradona’s Napoli win their first Serie A title, which the club and the city had waited sixty years for.',
    sourceUrl: 'https://en.wikipedia.org/wiki/S.S.C._Napoli',
  },
  {
    id: 'euro-1988-van-basten', category: 'matches', eventDate: '1988-06-25',
    title: 'La volée di van Basten', titleEn: 'Van Basten’s volley',
    description: 'Il 25 giugno 1988 a Monaco l’Olanda batte 2-0 l’Unione Sovietica e vince l’Europeo: il secondo gol è una volée di van Basten da un angolo quasi impossibile.',
    descriptionEn: 'On 25 June 1988 in Munich the Netherlands beat the Soviet Union 2-0 to win the European Championship: the second goal is a van Basten volley from an almost impossible angle.',
    sourceUrl: 'https://en.wikipedia.org/wiki/UEFA_Euro_1988',
  },
  {
    id: 'bosman-1995', category: 'players', eventDate: '1995-12-15',
    title: 'La sentenza Bosman', titleEn: 'The Bosman ruling',
    description: 'Il 15 dicembre 1995 la Corte di giustizia europea stabilisce che un calciatore a fine contratto può cambiare squadra gratis: il mercato cambia per sempre.',
    descriptionEn: 'On 15 December 1995 the European Court of Justice rules that a player out of contract can move clubs for free, changing the transfer market for ever.',
    sourceUrl: 'https://en.wikipedia.org/wiki/Bosman_ruling',
  },
  {
    id: 'euro-1996-golden-goal', category: 'matches', eventDate: '1996-06-30',
    title: 'Il primo golden goal in una finale', titleEn: 'The first golden goal in a final',
    description: 'Il 30 giugno 1996 a Wembley Oliver Bierhoff segna il golden goal che dà alla Germania l’Europeo contro la Repubblica Ceca: è la prima finale di un grande torneo decisa così.',
    descriptionEn: 'On 30 June 1996 at Wembley Oliver Bierhoff scores the golden goal that gives Germany the European Championship against the Czech Republic, the first major final decided that way.',
    sourceUrl: 'https://en.wikipedia.org/wiki/UEFA_Euro_1996',
  },
  {
    id: 'euro-2000-trezeguet', category: 'matches', eventDate: '2000-07-02',
    title: 'Trezeguet decide l’Europeo', titleEn: 'Trezeguet decides the Euros',
    description: 'Il 2 luglio 2000 a Rotterdam la Francia batte l’Italia 2-1 con un golden goal di David Trezeguet e aggiunge l’Europeo al Mondiale del 1998.',
    descriptionEn: 'On 2 July 2000 in Rotterdam France beat Italy 2-1 with a David Trezeguet golden goal, adding the European title to their 1998 World Cup.',
    sourceUrl: 'https://en.wikipedia.org/wiki/UEFA_Euro_2000',
  },
  {
    id: 'arsenal-invincibles-2004', category: 'club', eventDate: '2004-04-25',
    title: 'Gli Invincibili dell’Arsenal', titleEn: 'Arsenal’s Invincibles',
    description: 'Il 25 aprile 2004 l’Arsenal pareggia 2-2 a casa del Tottenham e vince la Premier League. Chiuderà la stagione senza una sola sconfitta in campionato.',
    descriptionEn: 'On 25 April 2004 Arsenal draw 2-2 at Tottenham and win the Premier League. They will finish the season without a single league defeat.',
    sourceUrl: 'https://en.wikipedia.org/wiki/The_Invincibles_(football)',
  },
  {
    id: 'barcelona-rome-2009', category: 'matches', eventDate: '2009-05-27',
    title: 'Il Barcellona di Guardiola a Roma', titleEn: 'Guardiola’s Barcelona in Rome',
    description: 'Il 27 maggio 2009 a Roma il Barcellona batte 2-0 il Manchester United e vince la Champions League, completando il primo triplete nella storia del club.',
    descriptionEn: 'On 27 May 2009 in Rome Barcelona beat Manchester United 2-0 to win the Champions League, completing the club’s first ever treble.',
    sourceUrl: 'https://en.wikipedia.org/wiki/2009_UEFA_Champions_League_final',
  },
  {
    id: 'chelsea-munich-2012', category: 'matches', eventDate: '2012-05-19',
    title: 'Il Chelsea vince a Monaco', titleEn: 'Chelsea win in Munich',
    description: 'Il 19 maggio 2012 il Chelsea batte il Bayern Monaco ai rigori nella finale di Champions League giocata all’Allianz Arena, casa dei tedeschi, e vince il suo primo titolo europeo.',
    descriptionEn: 'On 19 May 2012 Chelsea beat Bayern Munich on penalties in the Champions League final played at Bayern’s own Allianz Arena, winning their first European Cup.',
    sourceUrl: 'https://en.wikipedia.org/wiki/2012_UEFA_Champions_League_final',
  },
  {
    id: 'leicester-2016', category: 'club', eventDate: '2016-05-02',
    title: 'La favola del Leicester', titleEn: 'Leicester’s fairytale',
    description: 'Il 2 maggio 2016 il Leicester City vince la Premier League. A inizio stagione i bookmaker davano la squadra a 5000 a 1.',
    descriptionEn: 'On 2 May 2016 Leicester City win the Premier League. At the start of the season bookmakers had put them at 5000 to 1.',
    sourceUrl: 'https://en.wikipedia.org/wiki/2015%E2%80%9316_Leicester_City_F.C._season',
  },
  {
    id: 'neymar-psg-2017', category: 'players', eventDate: '2017-08-03',
    title: 'Neymar al PSG per 222 milioni', titleEn: 'Neymar joins PSG for €222 million',
    description: 'Il 3 agosto 2017 il Paris Saint-Germain preleva Neymar dal Barcellona pagando la clausola rescissoria da 222 milioni di euro: è il trasferimento più caro di sempre.',
    descriptionEn: 'On 3 August 2017 Paris Saint-Germain sign Neymar from Barcelona by paying his €222 million release clause, the most expensive transfer ever.',
    sourceUrl: 'https://en.wikipedia.org/wiki/Neymar',
  },
  {
    id: 'liverpool-madrid-2019', category: 'matches', eventDate: '2019-06-01',
    title: 'Il Liverpool vince la sesta Coppa', titleEn: 'Liverpool win a sixth European Cup',
    description: 'Il 1° giugno 2019 a Madrid il Liverpool batte 2-0 il Tottenham e vince la sua sesta Champions League, con il gol decisivo di Origi nel finale.',
    descriptionEn: 'On 1 June 2019 in Madrid Liverpool beat Tottenham 2-0 to win their sixth European Cup, with a late goal from Origi sealing it.',
    sourceUrl: 'https://en.wikipedia.org/wiki/2019_UEFA_Champions_League_final',
  },
];
