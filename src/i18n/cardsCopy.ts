import type { SupportedLocale } from './locales';
import type { Rarity } from '../data/collections';

/** Testi delle figurine. I nomi dei personaggi restano in italiano in tutte le lingue. */
type CardsCopy = {
  rarity: Record<Rarity, string>;
  duplicateXp: (xp: number) => string;
  cards: Record<string, { role: string; line: string }>;
};

const build = (rarity: [string, string, string], duplicate: string, rows: [string, string][]): CardsCopy => ({
  rarity: { common: rarity[0], rare: rarity[1], legendary: rarity[2] },
  duplicateXp: (xp) => `${duplicate}: +${xp} XP`,
  cards: Object.fromEntries(rows.map(([role, line], index) => [`c${String(index + 1).padStart(2, '0')}`, { role, line }])),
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
  ]),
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
  ]),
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
  ]),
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
  ]),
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
  ]),
};
