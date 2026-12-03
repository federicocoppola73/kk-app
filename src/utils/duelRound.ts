/**
 * Le 10 domande di un duello con i giocatori scaricati: il duello non si basa piu' solo sul seme (che darebbe domande
 * diverse se i due telefoni hanno dati diversi), ma conserva i codici esatti delle domande e delle risposte.
 * Formato: 10 codici dei giocatori giusti, poi 6 codici di risposta per ogni domanda, nell'ordine mostrato.
 */
export const DUEL_ROUND_QUESTIONS = 10;
export const DUEL_ROUND_OPTIONS = 6;
export const DUEL_ROUND_SIZE = DUEL_ROUND_QUESTIONS * (1 + DUEL_ROUND_OPTIONS);

type WithId = { id: string };
export type RoundQuestion<T extends WithId> = { player: T; options: T[] };

/** Null se il round non ha la forma attesa (10 domande da 6 risposte che contengono il giocatore giusto). */
export function encodeRound<T extends WithId>(questions: RoundQuestion<T>[]): string[] | null {
  if (questions.length !== DUEL_ROUND_QUESTIONS) return null;
  const answers: string[] = [];
  const options: string[] = [];
  for (const q of questions) {
    if (q.options.length !== DUEL_ROUND_OPTIONS || !q.options.some((o) => o.id === q.player.id)) return null;
    answers.push(q.player.id);
    q.options.forEach((o) => options.push(o.id));
  }
  return [...answers, ...options];
}

/** Ricostruisce le domande dai codici con i dati locali. Null se manca anche un solo giocatore o il round e' malformato. */
export function decodeRound<T extends WithId>(ids: string[], find: (id: string) => T | undefined): RoundQuestion<T>[] | null {
  if (ids.length !== DUEL_ROUND_SIZE || ids.some((id) => typeof id !== 'string')) return null;
  const out: RoundQuestion<T>[] = [];
  for (let q = 0; q < DUEL_ROUND_QUESTIONS; q += 1) {
    const player = find(ids[q]);
    const options: T[] = [];
    for (let k = 0; k < DUEL_ROUND_OPTIONS; k += 1) {
      const option = find(ids[DUEL_ROUND_QUESTIONS + q * DUEL_ROUND_OPTIONS + k]);
      if (!option) return null;
      options.push(option);
    }
    if (!player || !options.some((o) => o.id === player.id)) return null;
    out.push({ player, options });
  }
  return out;
}
