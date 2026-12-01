import type { Localized } from './challenges';

export type FootballFact = { year: number; title: Localized; text: Localized };

/** "Oggi nel calcio": one fact per day, picked by day of the year (see pickFactOfTheDay). */
export const FOOTBALL_FACTS: FootballFact[] = [
  {
    year: 1930,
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
    year: 1863,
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
    year: 1904,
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
    year: 1966,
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
    year: 1970,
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
    year: 1888,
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
];

export function pickFactOfTheDay(now: Date = new Date()): FootballFact {
  const start = new Date(now.getFullYear(), 0, 0);
  const dayOfYear = Math.floor((now.getTime() - start.getTime()) / 86400000);
  return FOOTBALL_FACTS[dayOfYear % FOOTBALL_FACTS.length];
}
