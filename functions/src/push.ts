/** Notifiche push dei duelli: testi nelle 5 lingue e regole di quando inviarle (la logica pura sta qui, l'invio in index.ts). */

export type PushLocale = 'it' | 'en' | 'es' | 'fr' | 'de';
export const PUSH_LOCALES: PushLocale[] = ['it', 'en', 'es', 'fr', 'de'];
export type PushText = { title: string; body: string };

/** Quanto prima della scadenza ricordare a chi ha una sfida ancora da giocare. */
export const REMINDER_WINDOW_MS = 3 * 3600 * 1000;

export const asLocale = (value: unknown): PushLocale => (PUSH_LOCALES as string[]).includes(value as string) ? (value as PushLocale) : 'en';

const TITLE: Record<PushLocale, string> = { it: 'Kit & Kick · Duelli', en: 'Kit & Kick · Duels', es: 'Kit & Kick · Duelos', fr: 'Kit & Kick · Duels', de: 'Kit & Kick · Duelle' };

export function receivedText(locale: PushLocale, challenger: string): PushText {
  const body = {
    it: `${challenger} ti ha sfidato! Hai 24 ore per rispondere.`,
    en: `${challenger} challenged you! You have 24 hours to reply.`,
    es: `¡${challenger} te ha retado! Tienes 24 horas para responder.`,
    fr: `${challenger} t’a défié ! Tu as 24 heures pour répondre.`,
    de: `${challenger} hat dich herausgefordert! Du hast 24 Stunden Zeit.`,
  }[locale];
  return { title: TITLE[locale], body };
}

export type DuelOutcome = 'win' | 'loss' | 'draw' | 'forfeit';

/** Per chi ha lanciato la sfida: com'e' finita. `forfeit` = l'avversario ha abbandonato (vittoria a tavolino). */
export function resultText(locale: PushLocale, opponent: string, outcome: DuelOutcome): PushText {
  const body = {
    win: { it: `Hai vinto il duello contro ${opponent}!`, en: `You won the duel against ${opponent}!`, es: `¡Ganaste el duelo contra ${opponent}!`, fr: `Tu as gagné le duel contre ${opponent} !`, de: `Du hast das Duell gegen ${opponent} gewonnen!` },
    loss: { it: `${opponent} ha vinto il duello. Rivincita?`, en: `${opponent} won the duel. Rematch?`, es: `${opponent} ganó el duelo. ¿Revancha?`, fr: `${opponent} a gagné le duel. Revanche ?`, de: `${opponent} hat das Duell gewonnen. Revanche?` },
    draw: { it: `Duello pareggiato con ${opponent}.`, en: `The duel with ${opponent} ended in a draw.`, es: `Duelo empatado con ${opponent}.`, fr: `Duel nul avec ${opponent}.`, de: `Das Duell mit ${opponent} endete unentschieden.` },
    forfeit: { it: `${opponent} ha abbandonato: vinci il duello a tavolino.`, en: `${opponent} gave up: you win the duel.`, es: `${opponent} abandonó: ganas el duelo.`, fr: `${opponent} a abandonné : tu gagnes le duel.`, de: `${opponent} hat aufgegeben: Du gewinnst das Duell.` },
  }[outcome][locale];
  return { title: TITLE[locale], body };
}

export function expiringText(locale: PushLocale, challenger: string, hours: number): PushText {
  const h = Math.max(1, Math.round(hours));
  const body = {
    it: `La sfida di ${challenger} scade tra circa ${h} ${h === 1 ? 'ora' : 'ore'}. Gioca ora!`,
    en: `${challenger}’s challenge expires in about ${h} ${h === 1 ? 'hour' : 'hours'}. Play now!`,
    es: `El reto de ${challenger} caduca en unas ${h} ${h === 1 ? 'hora' : 'horas'}. ¡Juega ya!`,
    fr: `Le défi de ${challenger} expire dans environ ${h} ${h === 1 ? 'heure' : 'heures'}. Joue maintenant !`,
    de: `Die Herausforderung von ${challenger} läuft in etwa ${h} ${h === 1 ? 'Stunde' : 'Stunden'} ab. Spiel jetzt!`,
  }[locale];
  return { title: TITLE[locale], body };
}

export type ReminderCandidate = {
  status?: string;
  opponentUid?: string | null;
  opponentStartedMs?: number | null;
  expiresMs?: number | null;
  expiryNotified?: boolean;
};

/** Sfida a un avversario preciso, non ancora aperta, in scadenza entro 3 ore e mai ricordata. */
export function needsReminder(duel: ReminderCandidate, nowMs: number): boolean {
  if (duel.status !== 'pending' || !duel.opponentUid || duel.opponentStartedMs != null || duel.expiryNotified) return false;
  return typeof duel.expiresMs === 'number' && duel.expiresMs > nowMs && duel.expiresMs - nowMs <= REMINDER_WINDOW_MS;
}

/** Come e' finito il duello per chi l'ha lanciato. */
export function outcomeForChallenger(duel: { winner?: string | null; opponentResult?: { forfeit?: boolean } | null }): DuelOutcome {
  if (duel.winner === 'challenger') return duel.opponentResult?.forfeit ? 'forfeit' : 'win';
  if (duel.winner === 'opponent') return 'loss';
  return 'draw';
}
