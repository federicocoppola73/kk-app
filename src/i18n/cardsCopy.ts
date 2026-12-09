import type { SupportedLocale } from './locales';
import type { Rarity } from '../data/collections';

/** Testi delle figurine. I nomi dei personaggi restano in italiano in tutte le lingue. */
type CardsCopy = {
  rarity: Record<Rarity, string>;
  duplicateXp: (xp: number) => string;
  cards: Record<string, { role: string; line: string; name?: string }>;
};

const build = (rarity: [string, string, string], duplicate: string, rows: [string, string][], countryRole: string, countries: [string, string][], tournamentRole: string, tournaments: [string, string][]): CardsCopy => ({
  rarity: { common: rarity[0], rare: rarity[1], legendary: rarity[2] },
  duplicateXp: (xp) => `${duplicate}: +${xp} XP`,
  cards: Object.fromEntries([
    ...rows.map(([role, line], index) => [`c${String(index + 1).padStart(2, '0')}`, { role, line }]),
    ...countries.map(([name, line], index) => [`p${String(index + 1).padStart(2, '0')}`, { role: countryRole, line, name }]),
    ...tournaments.map(([name, line], index) => [`t${String(index + 1).padStart(2, '0')}`, { role: tournamentRole, line, name }]),
  ]),
});

export const cardsCopy: Record<SupportedLocale, CardsCopy> = {
  it: build(['COMUNE', 'RARA', 'LEGGENDARIA'], 'Doppione', [
    ['PORTIERE', 'Quando abbassa la serranda, non passa nessuno.'],
    ['TERZINO DESTRO', 'Su e giù per la fascia senza mai fermarsi.'],
    ['TERZINO SINISTRO', 'Parte in difesa e arriva in area avversaria.'],
    ['REGISTA', 'Lanci precisi al millimetro.'],
    ['DIFENSORE', 'Per superarlo serve una scala.'],
    ['DIFENSORE', 'Chiude tutto e butta via la chiave.'],
    ['ALA DESTRA', 'Lo vedi partire, non lo vedi arrivare.'],
    ['MEZZALA', 'Al novantesimo corre ancora.'],
    ['CENTRAVANTI', 'Il suo tiro buca la rete.'],
    ['FANTASISTA', 'Vede passaggi che non esistono.'],
    ['ALA SINISTRA', 'Ti salta anche in una cabina telefonica.'],
  ], 'PAESE DEL CALCIO', [['Brasile', '5 Mondiali vinti: nessuno come lui.'], ['Italia', '4 Mondiali vinti, e ancora in cerca del quinto.'], ['Germania', '4 Mondiali vinti, sempre freddi dal dischetto.'], ['Argentina', '3 Mondiali vinti, l’ultimo nel 2022.'], ['Francia', '2 Mondiali vinti: 1998 e 2018.'], ['Uruguay', '2 Mondiali vinti, il primo nel 1930.'], ['Spagna', '2 Mondiali vinti: 2010 e 2026.'], ['Inghilterra', '1 Mondiale vinto, nel 1966.'], ['Olanda', '3 finali mondiali, nessun titolo.'], ['Messico', 'Ha ospitato 3 Mondiali: 1970, 1986, 2026.']], 'TORNEO DI FANTASIA', [['Coppa delle Stelle', 'Solo chi brilla può sollevarla.'], ['Trofeo dei Due Mari', 'Si gioca dove due mari si incontrano.'], ['Supercoppa del Fulmine', 'Una partita, una scarica di energia.'], ['Torneo delle Isole', 'Palloni, palme e partite sulla spiaggia.'], ['Trofeo dell’Acquazzone', 'Si gioca anche sotto il diluvio.'], ['Torneo dei Campanili', 'Ogni paese tifa per il suo campanile.'], ['Coppa dei Giganti', 'Qui anche i campioni alzano lo sguardo.'], ['Coppa della Luna', 'Si decide sotto le luci della notte.'], ['Trofeo Ghiacciaio', 'Per vincerlo serve sangue freddo.'], ['Tricolore di Quartiere', 'Il torneo dove ci si conosce tutti.']]),
  en: build(['COMMON', 'RARE', 'LEGENDARY'], 'Duplicate', [
    ['GOALKEEPER', 'When he pulls down the shutter, nothing gets in.'],
    ['RIGHT BACK', 'Up and down the wing without ever stopping.'],
    ['LEFT BACK', 'Starts at the back, ends up in your box.'],
    ['PLAYMAKER', 'Passes measured to the millimetre.'],
    ['DEFENDER', 'You need a ladder to get past him.'],
    ['DEFENDER', 'Locks the door and throws away the key.'],
    ['RIGHT WINGER', 'You see him leave, you never see him arrive.'],
    ['CENTRAL MIDFIELDER', 'Still running in the ninetieth minute.'],
    ['STRIKER', 'His shots tear through the net.'],
    ['NUMBER TEN', 'Sees passes that don’t exist.'],
    ['LEFT WINGER', 'Could dribble past you in a phone box.'],
  ], 'FOOTBALL NATION', [['Brazil', '5 World Cups won: nobody does it like them.'], ['Italy', '4 World Cups won, still chasing a fifth.'], ['Germany', '4 World Cups won, ice cold from the spot.'], ['Argentina', '3 World Cups won, the latest in 2022.'], ['France', '2 World Cups won: 1998 and 2018.'], ['Uruguay', '2 World Cups won, the first in 1930.'], ['Spain', '2 World Cups won: 2010 and 2026.'], ['England', '1 World Cup won, in 1966.'], ['Netherlands', '3 World Cup finals, no title.'], ['Mexico', 'Hosted 3 World Cups: 1970, 1986, 2026.']], 'FANTASY TOURNAMENT', [['Coppa delle Stelle', 'Only those who shine can lift it.'], ['Trofeo dei Due Mari', 'Played where two seas meet.'], ['Supercoppa del Fulmine', 'One match, one jolt of energy.'], ['Torneo delle Isole', 'Footballs, palm trees and beach matches.'], ['Trofeo dell’Acquazzone', 'Played even in a downpour.'], ['Torneo dei Campanili', 'Every village cheers for its own bell tower.'], ['Coppa dei Giganti', 'Even champions look up here.'], ['Coppa della Luna', 'Decided under the lights of the night.'], ['Trofeo Ghiacciaio', 'You need a cool head to win it.'], ['Tricolore di Quartiere', 'The tournament where everyone knows each other.']]),
  es: build(['COMÚN', 'RARA', 'LEGENDARIA'], 'Repetida', [
    ['PORTERO', 'Cuando baja la persiana, no pasa nadie.'],
    ['LATERAL DERECHO', 'Sube y baja por la banda sin parar.'],
    ['LATERAL IZQUIERDO', 'Sale desde atrás y acaba en el área rival.'],
    ['ORGANIZADOR', 'Pases medidos al milímetro.'],
    ['DEFENSA', 'Para superarlo hace falta una escalera.'],
    ['DEFENSA', 'Echa el cerrojo y tira la llave.'],
    ['EXTREMO DERECHO', 'Lo ves salir, no lo ves llegar.'],
    ['INTERIOR', 'En el minuto noventa sigue corriendo.'],
    ['DELANTERO CENTRO', 'Sus disparos rompen la red.'],
    ['MEDIAPUNTA', 'Ve pases que no existen.'],
    ['EXTREMO IZQUIERDO', 'Te regatea hasta en una cabina.'],
  ], 'PAÍS DEL FÚTBOL', [['Brasil', '5 Mundiales ganados: nadie como ellos.'], ['Italia', '4 Mundiales ganados y a por el quinto.'], ['Alemania', '4 Mundiales ganados, fríos desde los once metros.'], ['Argentina', '3 Mundiales ganados, el último en 2022.'], ['Francia', '2 Mundiales ganados: 1998 y 2018.'], ['Uruguay', '2 Mundiales ganados, el primero en 1930.'], ['España', '2 Mundiales ganados: 2010 y 2026.'], ['Inglaterra', '1 Mundial ganado, en 1966.'], ['Países Bajos', '3 finales mundialistas, ningún título.'], ['México', 'Ha organizado 3 Mundiales: 1970, 1986 y 2026.']], 'TORNEO DE FANTASÍA', [['Coppa delle Stelle', 'Solo quien brilla puede levantarla.'], ['Trofeo dei Due Mari', 'Se juega donde se encuentran dos mares.'], ['Supercoppa del Fulmine', 'Un partido, una descarga de energía.'], ['Torneo delle Isole', 'Balones, palmeras y partidos en la playa.'], ['Trofeo dell’Acquazzone', 'Se juega incluso bajo el diluvio.'], ['Torneo dei Campanili', 'Cada pueblo anima a su campanario.'], ['Coppa dei Giganti', 'Aquí hasta los campeones miran hacia arriba.'], ['Coppa della Luna', 'Se decide bajo las luces de la noche.'], ['Trofeo Ghiacciaio', 'Para ganarlo hace falta sangre fría.'], ['Tricolore di Quartiere', 'El torneo donde todos se conocen.']]),
  fr: build(['COMMUNE', 'RARE', 'LÉGENDAIRE'], 'Doublon', [
    ['GARDIEN', 'Quand il baisse le rideau, rien ne passe.'],
    ['ARRIÈRE DROIT', 'Il monte et descend sans jamais s’arrêter.'],
    ['ARRIÈRE GAUCHE', 'Parti de derrière, il finit dans ta surface.'],
    ['MENEUR RECULÉ', 'Des passes au millimètre.'],
    ['DÉFENSEUR', 'Pour le passer, il faut une échelle.'],
    ['DÉFENSEUR', 'Il ferme à clé et jette la clé.'],
    ['AILIER DROIT', 'On le voit partir, jamais arriver.'],
    ['MILIEU RELAYEUR', 'À la 90e minute, il court encore.'],
    ['AVANT-CENTRE', 'Ses frappes trouent les filets.'],
    ['NUMÉRO DIX', 'Il voit des passes qui n’existent pas.'],
    ['AILIER GAUCHE', 'Il te dribble même dans une cabine.'],
  ], 'PAYS DU FOOT', [['Brésil', '5 Coupes du monde gagnées : personne ne fait mieux.'], ['Italie', '4 Coupes du monde gagnées, à la poursuite de la 5e.'], ['Allemagne', '4 Coupes du monde gagnées, glacial aux tirs au but.'], ['Argentine', '3 Coupes du monde gagnées, la dernière en 2022.'], ['France', '2 Coupes du monde gagnées : 1998 et 2018.'], ['Uruguay', '2 Coupes du monde gagnées, la première en 1930.'], ['Espagne', '2 Coupes du monde gagnées : 2010 et 2026.'], ['Angleterre', '1 Coupe du monde gagnée, en 1966.'], ['Pays-Bas', '3 finales de Coupe du monde, aucun titre.'], ['Mexique', 'A organisé 3 Coupes du monde : 1970, 1986, 2026.']], 'TOURNOI DE FANTAISIE', [['Coppa delle Stelle', 'Seuls ceux qui brillent peuvent la soulever.'], ['Trofeo dei Due Mari', 'Il se joue là où deux mers se rencontrent.'], ['Supercoppa del Fulmine', 'Un match, une décharge d’énergie.'], ['Torneo delle Isole', 'Ballons, palmiers et matchs sur la plage.'], ['Trofeo dell’Acquazzone', 'On joue même sous le déluge.'], ['Torneo dei Campanili', 'Chaque village soutient son clocher.'], ['Coppa dei Giganti', 'Ici, même les champions lèvent les yeux.'], ['Coppa della Luna', 'Il se joue sous les lumières de la nuit.'], ['Trofeo Ghiacciaio', 'Pour le gagner, il faut du sang-froid.'], ['Tricolore di Quartiere', 'Le tournoi où tout le monde se connaît.']]),
  de: build(['HÄUFIG', 'SELTEN', 'LEGENDÄR'], 'Doppelt', [
    ['TORWART', 'Lässt er den Rollladen runter, kommt keiner durch.'],
    ['RECHTSVERTEIDIGER', 'Rauf und runter, ohne je stehen zu bleiben.'],
    ['LINKSVERTEIDIGER', 'Startet hinten und landet in deinem Strafraum.'],
    ['SPIELMACHER', 'Pässe auf den Millimeter genau.'],
    ['VERTEIDIGER', 'Um an ihm vorbeizukommen, braucht man eine Leiter.'],
    ['VERTEIDIGER', 'Schließt ab und wirft den Schlüssel weg.'],
    ['RECHTSAUSSEN', 'Man sieht ihn starten, aber nie ankommen.'],
    ['ACHTER', 'In der 90. Minute läuft er immer noch.'],
    ['MITTELSTÜRMER', 'Seine Schüsse zerreißen das Netz.'],
    ['ZEHNER', 'Sieht Pässe, die es nicht gibt.'],
    ['LINKSAUSSEN', 'Dribbelt dich sogar in der Telefonzelle aus.'],
  ], 'FUSSBALLNATION', [['Brasilien', '5 WM-Titel: Keiner wie sie.'], ['Italien', '4 WM-Titel und auf der Jagd nach dem fünften.'], ['Deutschland', '4 WM-Titel, eiskalt vom Punkt.'], ['Argentinien', '3 WM-Titel, der letzte 2022.'], ['Frankreich', '2 WM-Titel: 1998 und 2018.'], ['Uruguay', '2 WM-Titel, der erste 1930.'], ['Spanien', '2 WM-Titel: 2010 und 2026.'], ['England', '1 WM-Titel, im Jahr 1966.'], ['Niederlande', '3 WM-Finals, kein Titel.'], ['Mexiko', 'Gastgeber von 3 Weltmeisterschaften: 1970, 1986, 2026.']], 'PHANTASIE-TURNIER', [['Coppa delle Stelle', 'Nur wer glänzt, kann ihn heben.'], ['Trofeo dei Due Mari', 'Gespielt, wo zwei Meere sich treffen.'], ['Supercoppa del Fulmine', 'Ein Spiel, ein Energieblitz.'], ['Torneo delle Isole', 'Bälle, Palmen und Spiele am Strand.'], ['Trofeo dell’Acquazzone', 'Gespielt wird auch im Wolkenbruch.'], ['Torneo dei Campanili', 'Jedes Dorf hält zu seinem Kirchturm.'], ['Coppa dei Giganti', 'Hier schauen selbst Champions nach oben.'], ['Coppa della Luna', 'Entschieden unter den Lichtern der Nacht.'], ['Trofeo Ghiacciaio', 'Zum Siegen braucht man kühlen Kopf.'], ['Tricolore di Quartiere', 'Das Turnier, bei dem jeder jeden kennt.']]),
};
