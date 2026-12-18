import type { Localized } from './challenges';
import { pickFactByDate, type AutoFacts } from './factOfDay';
import OGGI from './oggi.json';
import { getFacts } from '../services/factsData';

export type FootballFact = { year: number; md?: string; title: Localized; text: Localized };

/** "Oggi nel calcio": one fact per day, picked by day of the year (see pickFactOfTheDay). */
export const FOOTBALL_FACTS: FootballFact[] = [
  {
    year: 1930, md: '07-30',
    title: { it: 'Nasce la Coppa del Mondo', en: 'The World Cup is born', es: 'Nace la Copa del Mundo', fr: 'Naissance de la Coupe du monde', de: 'Die Weltmeisterschaft beginnt' },
    text: {
      it: 'In Uruguay si gioca la prima Coppa del Mondo. I padroni di casa battono l’Argentina 4-2 nella finale di Montevideo e vincono il torneo.',
      en: 'The first World Cup is played in Uruguay. The hosts beat Argentina 4-2 in the final in Montevideo and win the tournament.',
      es: 'Se juega en Uruguay el primer Mundial. Los anfitriones vencen a Argentina por 4-2 en la final de Montevideo y ganan el torneo.',
      fr: 'La première Coupe du monde se joue en Uruguay. Le pays hôte bat l’Argentine 4-2 en finale à Montevideo et remporte le tournoi.',
      de: 'In Uruguay wird die erste Weltmeisterschaft ausgetragen. Der Gastgeber schlägt Argentinien im Finale von Montevideo mit 4:2 und wird Weltmeister.',
    },
  },
  {
    year: 1863, md: '10-26',
    title: { it: 'Nasce la Football Association', en: 'The Football Association is founded', es: 'Nace la Football Association', fr: 'Création de la Football Association', de: 'Die Football Association wird gegründet' },
    text: {
      it: 'Il 26 ottobre 1863, a Londra, viene fondata la Football Association. Da lì parte la scrittura delle prime regole comuni del gioco.',
      en: 'On 26 October 1863 the Football Association is founded in London. It starts the work on the first common rules of the game.',
      es: 'El 26 de octubre de 1863 se funda en Londres la Football Association. Comienza así la redacción de las primeras reglas comunes del juego.',
      fr: 'Le 26 octobre 1863, la Football Association est fondée à Londres. C’est le début de la rédaction des premières règles communes du jeu.',
      de: 'Am 26. Oktober 1863 wird in London die Football Association gegründet. Damit beginnt die Arbeit an den ersten gemeinsamen Regeln des Spiels.',
    },
  },
  {
    year: 1904, md: '05-21',
    title: { it: 'Nasce la FIFA', en: 'FIFA is founded', es: 'Nace la FIFA', fr: 'Création de la FIFA', de: 'Die FIFA wird gegründet' },
    text: {
      it: 'Il 21 maggio 1904, a Parigi, sette federazioni nazionali fondano la FIFA, l’organismo che oggi governa il calcio nel mondo.',
      en: 'On 21 May 1904, in Paris, seven national associations found FIFA, the body that governs world football today.',
      es: 'El 21 de mayo de 1904, en París, siete federaciones nacionales fundan la FIFA, el organismo que hoy gobierna el fútbol mundial.',
      fr: 'Le 21 mai 1904, à Paris, sept fédérations nationales fondent la FIFA, l’organisme qui dirige aujourd’hui le football mondial.',
      de: 'Am 21. Mai 1904 gründen in Paris sieben nationale Verbände die FIFA, den Weltfußballverband von heute.',
    },
  },
  {
    year: 1966, md: '07-30',
    title: { it: 'L’Inghilterra campione del mondo', en: 'England win the World Cup', es: 'Inglaterra, campeona del mundo', fr: 'L’Angleterre championne du monde', de: 'England wird Weltmeister' },
    text: {
      it: 'A Wembley l’Inghilterra batte la Germania Ovest 4-2 dopo i tempi supplementari. Geoff Hurst segna una tripletta in finale.',
      en: 'At Wembley, England beat West Germany 4-2 after extra time. Geoff Hurst scores a hat-trick in the final.',
      es: 'En Wembley, Inglaterra vence a Alemania Occidental por 4-2 tras la prórroga. Geoff Hurst marca un triplete en la final.',
      fr: 'À Wembley, l’Angleterre bat l’Allemagne de l’Ouest 4-2 après prolongation. Geoff Hurst marque un triplé en finale.',
      de: 'In Wembley schlägt England Westdeutschland nach Verlängerung mit 4:2. Geoff Hurst erzielt im Finale drei Tore.',
    },
  },
  {
    year: 1970, md: '06-21',
    title: { it: 'Il Brasile si prende la Coppa Rimet', en: 'Brazil keep the Jules Rimet Trophy', es: 'Brasil se queda con la Copa Jules Rimet', fr: 'Le Brésil garde le trophée Jules Rimet', de: 'Brasilien behält den Jules-Rimet-Pokal' },
    text: {
      it: 'In Messico il Brasile batte l’Italia 4-1 in finale e conquista il terzo Mondiale: la Coppa Rimet resta per sempre ai brasiliani.',
      en: 'In Mexico, Brazil beat Italy 4-1 in the final and win a third World Cup, so they keep the Jules Rimet Trophy for good.',
      es: 'En México, Brasil vence a Italia por 4-1 en la final y gana su tercer Mundial: la Copa Jules Rimet se queda para siempre en Brasil.',
      fr: 'Au Mexique, le Brésil bat l’Italie 4-1 en finale et remporte son troisième Mondial : il garde définitivement le trophée Jules Rimet.',
      de: 'In Mexiko schlägt Brasilien Italien im Finale mit 4:1 und gewinnt seinen dritten WM-Titel. Der Jules-Rimet-Pokal bleibt damit für immer in Brasilien.',
    },
  },
  {
    year: 1888, md: '09-08',
    title: { it: 'Parte il primo campionato', en: 'The first league kicks off', es: 'Arranca la primera liga', fr: 'Le premier championnat démarre', de: 'Die erste Liga startet' },
    text: {
      it: 'In Inghilterra comincia la Football League, il primo campionato professionistico, con 12 club. Il Preston North End vince senza perdere una partita.',
      en: 'The Football League, the first professional league, begins in England with 12 clubs. Preston North End win it without losing a game.',
      es: 'En Inglaterra comienza la Football League, la primera liga profesional, con 12 clubes. El Preston North End la gana sin perder ningún partido.',
      fr: 'En Angleterre débute la Football League, le premier championnat professionnel, avec 12 clubs. Preston North End le remporte sans perdre un match.',
      de: 'In England beginnt die Football League, die erste Profiliga, mit 12 Vereinen. Preston North End gewinnt sie ohne eine einzige Niederlage.',
    },
  },
  {
    year: 1992,
    title: { it: 'Arriva la regola del retropassaggio', en: 'The back-pass rule arrives', es: 'Llega la regla de la cesión', fr: 'La règle de la passe en retrait arrive', de: 'Die Rückpassregel kommt' },
    text: {
      it: 'Da questo anno il portiere non può più prendere con le mani il pallone passato volontariamente col piede da un compagno. Il gioco diventa più veloce.',
      en: 'From this year a goalkeeper may no longer pick up with his hands a ball deliberately kicked to him by a team-mate. The game gets faster.',
      es: 'Desde este año el portero ya no puede coger con las manos un balón que un compañero le pasa voluntariamente con el pie. El juego se vuelve más rápido.',
      fr: 'À partir de cette année, le gardien ne peut plus prendre à la main un ballon qu’un coéquipier lui passe volontairement du pied. Le jeu devient plus rapide.',
      de: 'Ab diesem Jahr darf der Torwart einen absichtlich mit dem Fuß zugespielten Ball nicht mehr mit den Händen aufnehmen. Das Spiel wird schneller.',
    },
  },
  {
    year: 1872, md: '11-30',
    title: { it: 'La prima partita internazionale', en: 'The first international match', es: 'El primer partido internacional', fr: 'Le premier match international', de: 'Das erste Länderspiel' },
    text: {
      it: 'Il 30 novembre 1872 a Glasgow Scozia e Inghilterra giocano la prima partita internazionale ufficiale: finisce 0-0.',
      en: 'On 30 November 1872 Scotland and England play the first official international match in Glasgow. It ends 0-0.',
      es: 'El 30 de noviembre de 1872 Escocia e Inglaterra juegan en Glasgow el primer partido internacional oficial. Termina 0-0.',
      fr: 'Le 30 novembre 1872 à Glasgow, l’Écosse et l’Angleterre disputent le premier match international officiel. Il se termine sur un 0-0.',
      de: 'Am 30. November 1872 spielen Schottland und England in Glasgow das erste offizielle Länderspiel. Es endet 0:0.',
    },
  },
  {
    year: 1934, md: '06-10',
    title: { it: 'L’Italia campione del mondo', en: 'Italy world champions', es: 'Italia, campeona del mundo', fr: 'L’Italie championne du monde', de: 'Italien wird Weltmeister' },
    text: {
      it: 'Il 10 giugno 1934 a Roma l’Italia batte la Cecoslovacchia 2-1 ai supplementari e vince il suo primo Mondiale, giocato in casa.',
      en: 'On 10 June 1934 in Rome Italy beat Czechoslovakia 2-1 after extra time and win their first World Cup, played at home.',
      es: 'El 10 de junio de 1934 en Roma Italia vence 2-1 a Checoslovaquia en la prórroga y gana su primer Mundial, jugado en casa.',
      fr: 'Le 10 juin 1934 à Rome, l’Italie bat la Tchécoslovaquie 2-1 après prolongation et remporte sa première Coupe du monde, jouée à domicile.',
      de: 'Am 10. Juni 1934 schlägt Italien in Rom die Tschechoslowakei nach Verlängerung 2:1 und gewinnt seine erste Weltmeisterschaft, im eigenen Land.',
    },
  },
  {
    year: 1954, md: '07-04',
    title: { it: 'Il miracolo di Berna', en: 'The Miracle of Bern', es: 'El milagro de Berna', fr: 'Le miracle de Berne', de: 'Das Wunder von Bern' },
    text: {
      it: 'Il 4 luglio 1954 la Germania Ovest batte 3-2 la grande Ungheria di Puskás nella finale del Mondiale, a Berna. Gli ungheresi erano imbattuti da quattro anni.',
      en: 'On 4 July 1954 West Germany beat the great Hungary of Puskás 3-2 in the World Cup final in Bern. The Hungarians had been unbeaten for four years.',
      es: 'El 4 de julio de 1954 Alemania Occidental vence 3-2 a la gran Hungría de Puskás en la final del Mundial, en Berna. Los húngaros llevaban cuatro años sin perder.',
      fr: 'Le 4 juillet 1954, l’Allemagne de l’Ouest bat 3-2 la grande Hongrie de Puskás en finale de la Coupe du monde, à Berne. Les Hongrois étaient invaincus depuis quatre ans.',
      de: 'Am 4. Juli 1954 schlägt Westdeutschland im WM-Finale von Bern das große Ungarn um Puskás mit 3:2. Die Ungarn waren vier Jahre lang unbesiegt.',
    },
  },
  {
    year: 1956, md: '06-13',
    title: { it: 'La prima Coppa dei Campioni', en: 'The first European Cup', es: 'La primera Copa de Europa', fr: 'La première Coupe des clubs champions', de: 'Der erste Europapokal der Landesmeister' },
    text: {
      it: 'Il 13 giugno 1956 a Parigi il Real Madrid batte 4-3 il Reims nella prima finale della Coppa dei Campioni. Ne vincerà cinque di fila.',
      en: 'On 13 June 1956 in Paris Real Madrid beat Reims 4-3 in the first European Cup final. They will win five in a row.',
      es: 'El 13 de junio de 1956 en París el Real Madrid vence 4-3 al Reims en la primera final de la Copa de Europa. Ganará cinco seguidas.',
      fr: 'Le 13 juin 1956 à Paris, le Real Madrid bat Reims 4-3 lors de la première finale de la Coupe d’Europe des clubs champions. Il en gagnera cinq d’affilée.',
      de: 'Am 13. Juni 1956 schlägt Real Madrid in Paris Reims mit 4:3 im ersten Europapokalfinale. Es wird fünfmal in Folge gewinnen.',
    },
  },
  {
    year: 1960, md: '07-10',
    title: { it: 'Il primo Europeo', en: 'The first European Championship', es: 'La primera Eurocopa', fr: 'Le premier Championnat d’Europe', de: 'Die erste Europameisterschaft' },
    text: {
      it: 'Il 10 luglio 1960 a Parigi l’Unione Sovietica batte la Jugoslavia 2-1 ai supplementari e vince il primo Campionato europeo.',
      en: 'On 10 July 1960 in Paris the Soviet Union beat Yugoslavia 2-1 after extra time to win the first European Championship.',
      es: 'El 10 de julio de 1960 en París la Unión Soviética vence 2-1 a Yugoslavia en la prórroga y gana la primera Eurocopa.',
      fr: 'Le 10 juillet 1960 à Paris, l’Union soviétique bat la Yougoslavie 2-1 après prolongation et remporte le premier Championnat d’Europe.',
      de: 'Am 10. Juli 1960 schlägt die Sowjetunion in Paris Jugoslawien nach Verlängerung 2:1 und gewinnt die erste Europameisterschaft.',
    },
  },
  {
    year: 1974, md: '07-07',
    title: { it: 'Il calcio totale in finale', en: 'Total football in the final', es: 'El fútbol total en la final', fr: 'Le football total en finale', de: 'Totaler Fußball im Finale' },
    text: {
      it: 'Il 7 luglio 1974 a Monaco la Germania Ovest batte 2-1 l’Olanda di Cruijff, che era passata in vantaggio dopo due minuti senza che i tedeschi toccassero palla.',
      en: 'On 7 July 1974 in Munich West Germany beat Cruyff’s Netherlands 2-1. The Dutch had scored after two minutes without a German touching the ball.',
      es: 'El 7 de julio de 1974 en Múnich Alemania Occidental vence 2-1 a la Holanda de Cruyff, que se había adelantado a los dos minutos sin que los alemanes tocaran el balón.',
      fr: 'Le 7 juillet 1974 à Munich, l’Allemagne de l’Ouest bat 2-1 les Pays-Bas de Cruyff, qui avaient ouvert le score après deux minutes sans que les Allemands touchent le ballon.',
      de: 'Am 7. Juli 1974 schlägt Westdeutschland in München die Niederlande um Cruyff mit 2:1. Die Holländer waren nach zwei Minuten in Führung gegangen, ohne dass ein Deutscher den Ball berührt hatte.',
    },
  },
  {
    year: 1978, md: '06-25',
    title: { it: 'L’Argentina vince in casa', en: 'Argentina win at home', es: 'Argentina gana en casa', fr: 'L’Argentine gagne à domicile', de: 'Argentinien gewinnt zu Hause' },
    text: {
      it: 'Il 25 giugno 1978 a Buenos Aires l’Argentina batte 3-1 l’Olanda ai supplementari e vince il suo primo Mondiale. Kempes segna due gol.',
      en: 'On 25 June 1978 in Buenos Aires Argentina beat the Netherlands 3-1 after extra time and win their first World Cup. Kempes scores twice.',
      es: 'El 25 de junio de 1978 en Buenos Aires Argentina vence 3-1 a Holanda en la prórroga y gana su primer Mundial. Kempes marca dos goles.',
      fr: 'Le 25 juin 1978 à Buenos Aires, l’Argentine bat les Pays-Bas 3-1 après prolongation et remporte sa première Coupe du monde. Kempes marque deux buts.',
      de: 'Am 25. Juni 1978 schlägt Argentinien in Buenos Aires die Niederlande nach Verlängerung 3:1 und wird erstmals Weltmeister. Kempes trifft zweimal.',
    },
  },
  {
    year: 1982, md: '07-11',
    title: { it: 'Il Mundial di Paolo Rossi', en: 'Paolo Rossi’s World Cup', es: 'El Mundial de Paolo Rossi', fr: 'La Coupe du monde de Paolo Rossi', de: 'Paolo Rossis Weltmeisterschaft' },
    text: {
      it: 'L’11 luglio 1982 a Madrid l’Italia batte 3-1 la Germania Ovest e vince il suo terzo Mondiale, con i gol di Rossi, Tardelli e Altobelli.',
      en: 'On 11 July 1982 in Madrid Italy beat West Germany 3-1 and win their third World Cup, with goals from Rossi, Tardelli and Altobelli.',
      es: 'El 11 de julio de 1982 en Madrid Italia vence 3-1 a Alemania Occidental y gana su tercer Mundial, con goles de Rossi, Tardelli y Altobelli.',
      fr: 'Le 11 juillet 1982 à Madrid, l’Italie bat l’Allemagne de l’Ouest 3-1 et gagne sa troisième Coupe du monde, avec des buts de Rossi, Tardelli et Altobelli.',
      de: 'Am 11. Juli 1982 schlägt Italien in Madrid Westdeutschland 3:1 und wird zum dritten Mal Weltmeister, mit Toren von Rossi, Tardelli und Altobelli.',
    },
  },
  {
    year: 1986, md: '06-22',
    title: { it: 'Maradona contro l’Inghilterra', en: 'Maradona against England', es: 'Maradona contra Inglaterra', fr: 'Maradona contre l’Angleterre', de: 'Maradona gegen England' },
    text: {
      it: 'Il 22 giugno 1986 a Città del Messico, nei quarti, l’Argentina batte 2-1 l’Inghilterra: Maradona segna prima la “mano de Dios”, poi dopo una corsa di oltre 60 metri.',
      en: 'On 22 June 1986 in Mexico City, in the quarter-finals, Argentina beat England 2-1: Maradona scores first the “Hand of God”, then after a run of over 60 metres.',
      es: 'El 22 de junio de 1986 en Ciudad de México, en cuartos, Argentina vence 2-1 a Inglaterra: Maradona marca primero la “mano de Dios” y luego tras una carrera de más de 60 metros.',
      fr: 'Le 22 juin 1986 à Mexico, en quarts de finale, l’Argentine bat l’Angleterre 2-1 : Maradona marque d’abord la « main de Dieu », puis après une course de plus de 60 mètres.',
      de: 'Am 22. Juni 1986 schlägt Argentinien in Mexiko-Stadt im Viertelfinale England 2:1: Maradona erzielt erst die „Hand Gottes“, dann nach einem Lauf über mehr als 60 Meter das zweite Tor.',
    },
  },
  {
    year: 1994, md: '07-17',
    title: { it: 'Il rigore di Baggio', en: 'Baggio’s penalty', es: 'El penalti de Baggio', fr: 'Le penalty de Baggio', de: 'Baggios Elfmeter' },
    text: {
      it: 'Il 17 luglio 1994 a Pasadena la finale del Mondiale tra Brasile e Italia finisce 0-0. Si decide ai rigori: il Brasile vince 3-2 dopo l’errore di Roberto Baggio.',
      en: 'On 17 July 1994 in Pasadena the World Cup final between Brazil and Italy ends 0-0. Penalties decide it: Brazil win 3-2 after Roberto Baggio’s miss.',
      es: 'El 17 de julio de 1994 en Pasadena la final del Mundial entre Brasil e Italia termina 0-0. Se decide en los penaltis: Brasil gana 3-2 tras el fallo de Roberto Baggio.',
      fr: 'Le 17 juillet 1994 à Pasadena, la finale de la Coupe du monde entre le Brésil et l’Italie se termine sur 0-0. Aux tirs au but, le Brésil gagne 3-2 après le tir raté de Roberto Baggio.',
      de: 'Am 17. Juli 1994 endet das WM-Finale zwischen Brasilien und Italien in Pasadena 0:0. Im Elfmeterschießen gewinnt Brasilien mit 3:2, nachdem Roberto Baggio verschossen hat.',
    },
  },
  {
    year: 1998, md: '07-12',
    title: { it: 'La Francia campione del mondo', en: 'France world champions', es: 'Francia, campeona del mundo', fr: 'La France championne du monde', de: 'Frankreich wird Weltmeister' },
    text: {
      it: 'Il 12 luglio 1998 allo Stade de France la Francia batte 3-0 il Brasile e vince il suo primo Mondiale. Zidane segna due gol di testa.',
      en: 'On 12 July 1998 at the Stade de France France beat Brazil 3-0 and win their first World Cup. Zidane scores two headers.',
      es: 'El 12 de julio de 1998 en el Stade de France Francia vence 3-0 a Brasil y gana su primer Mundial. Zidane marca dos goles de cabeza.',
      fr: 'Le 12 juillet 1998 au Stade de France, la France bat le Brésil 3-0 et gagne sa première Coupe du monde. Zidane marque deux buts de la tête.',
      de: 'Am 12. Juli 1998 schlägt Frankreich im Stade de France Brasilien 3:0 und gewinnt seinen ersten WM-Titel. Zidane trifft zweimal per Kopf.',
    },
  },
  {
    year: 2005, md: '05-25',
    title: { it: 'Il miracolo di Istanbul', en: 'The Miracle of Istanbul', es: 'El milagro de Estambul', fr: 'Le miracle d’Istanbul', de: 'Das Wunder von Istanbul' },
    text: {
      it: 'Il 25 maggio 2005 a Istanbul il Liverpool, sotto 3-0 all’intervallo contro il Milan, pareggia 3-3 in sei minuti e vince la Champions League ai rigori.',
      en: 'On 25 May 2005 in Istanbul Liverpool, 3-0 down at half-time against Milan, draw level at 3-3 in six minutes and win the Champions League on penalties.',
      es: 'El 25 de mayo de 2005 en Estambul el Liverpool, perdiendo 3-0 al descanso contra el Milan, empata 3-3 en seis minutos y gana la Champions League en los penaltis.',
      fr: 'Le 25 mai 2005 à Istanbul, Liverpool, mené 3-0 à la mi-temps par le Milan, égalise 3-3 en six minutes et remporte la Ligue des champions aux tirs au but.',
      de: 'Am 25. Mai 2005 gleicht der FC Liverpool in Istanbul gegen Milan einen 0:3-Halbzeitrückstand innerhalb von sechs Minuten aus und gewinnt die Champions League im Elfmeterschießen.',
    },
  },
  {
    year: 2006, md: '07-09',
    title: { it: 'L’Italia vince il quarto Mondiale', en: 'Italy win a fourth World Cup', es: 'Italia gana su cuarto Mundial', fr: 'L’Italie remporte sa quatrième Coupe du monde', de: 'Italien holt den vierten WM-Titel' },
    text: {
      it: 'Il 9 luglio 2006 a Berlino l’Italia batte la Francia 5-3 ai rigori dopo l’1-1 e vince il suo quarto Mondiale. Nei supplementari Zidane viene espulso.',
      en: 'On 9 July 2006 in Berlin Italy beat France 5-3 on penalties after a 1-1 draw to win their fourth World Cup. Zidane is sent off in extra time.',
      es: 'El 9 de julio de 2006 en Berlín Italia vence 5-3 a Francia en los penaltis tras el 1-1 y gana su cuarto Mundial. En la prórroga Zidane es expulsado.',
      fr: 'Le 9 juillet 2006 à Berlin, l’Italie bat la France 5-3 aux tirs au but après un 1-1 et gagne sa quatrième Coupe du monde. Zidane est expulsé pendant la prolongation.',
      de: 'Am 9. Juli 2006 schlägt Italien in Berlin Frankreich nach dem 1:1 im Elfmeterschießen 5:3 und wird zum vierten Mal Weltmeister. In der Verlängerung wird Zidane vom Platz gestellt.',
    },
  },
  {
    year: 2014, md: '07-08',
    title: { it: 'Il 7-1 del Mineirão', en: 'The 7-1 at the Mineirão', es: 'El 7-1 del Mineirão', fr: 'Le 7-1 du Mineirão', de: 'Das 7:1 im Mineirão' },
    text: {
      it: 'L’8 luglio 2014 a Belo Horizonte la Germania batte 7-1 il Brasile in semifinale: cinque gol nei primi 29 minuti, la sconfitta più pesante della storia della Seleção.',
      en: 'On 8 July 2014 in Belo Horizonte Germany beat Brazil 7-1 in the semi-final: five goals in the first 29 minutes, the heaviest defeat in the Seleção’s history.',
      es: 'El 8 de julio de 2014 en Belo Horizonte Alemania vence 7-1 a Brasil en semifinales: cinco goles en los primeros 29 minutos, la peor derrota de la historia de la Canarinha.',
      fr: 'Le 8 juillet 2014 à Belo Horizonte, l’Allemagne bat le Brésil 7-1 en demi-finale : cinq buts en 29 minutes, la plus lourde défaite de l’histoire de la Seleção.',
      de: 'Am 8. Juli 2014 schlägt Deutschland in Belo Horizonte Brasilien im Halbfinale 7:1: fünf Tore in den ersten 29 Minuten, die höchste Niederlage in der Geschichte der Seleção.',
    },
  },
  {
    year: 2021, md: '07-11',
    title: { it: 'L’Italia campione d’Europa', en: 'Italy European champions', es: 'Italia, campeona de Europa', fr: 'L’Italie championne d’Europe', de: 'Italien ist Europameister' },
    text: {
      it: 'L’11 luglio 2021 a Wembley l’Italia batte l’Inghilterra ai rigori dopo l’1-1 e vince il suo secondo Europeo, 53 anni dopo il primo.',
      en: 'On 11 July 2021 at Wembley Italy beat England on penalties after a 1-1 draw and win their second European Championship, 53 years after the first.',
      es: 'El 11 de julio de 2021 en Wembley Italia vence a Inglaterra en los penaltis tras el 1-1 y gana su segunda Eurocopa, 53 años después de la primera.',
      fr: 'Le 11 juillet 2021 à Wembley, l’Italie bat l’Angleterre aux tirs au but après un 1-1 et remporte son deuxième Euro, 53 ans après le premier.',
      de: 'Am 11. Juli 2021 schlägt Italien in Wembley England nach dem 1:1 im Elfmeterschießen und gewinnt seinen zweiten EM-Titel, 53 Jahre nach dem ersten.',
    },
  },
  {
    year: 2022, md: '12-18',
    title: { it: 'Messi campione del mondo', en: 'Messi, world champion', es: 'Messi, campeón del mundo', fr: 'Messi champion du monde', de: 'Messi ist Weltmeister' },
    text: {
      it: 'Il 18 dicembre 2022 a Lusail l’Argentina batte la Francia ai rigori dopo un 3-3 e vince il Mondiale. Mbappé segna una tripletta in finale.',
      en: 'On 18 December 2022 in Lusail Argentina beat France on penalties after a 3-3 draw and win the World Cup. Mbappé scores a hat-trick in the final.',
      es: 'El 18 de diciembre de 2022 en Lusail Argentina vence a Francia en los penaltis tras un 3-3 y gana el Mundial. Mbappé marca un triplete en la final.',
      fr: 'Le 18 décembre 2022 à Lusail, l’Argentine bat la France aux tirs au but après un 3-3 et remporte la Coupe du monde. Mbappé signe un triplé en finale.',
      de: 'Am 18. Dezember 2022 schlägt Argentinien in Lusail Frankreich nach dem 3:3 im Elfmeterschießen und wird Weltmeister. Mbappé erzielt im Finale einen Hattrick.',
    },
  },
];

export function pickFactOfTheDay(now: Date = new Date()): FootballFact {
  const f = getFacts();   // fatti scaricati, se ci sono
  return pickFactByDate((f?.hand as FootballFact[] | undefined) ?? FOOTBALL_FACTS, f?.auto ?? (OGGI as unknown as AutoFacts), now) as FootballFact;
}
