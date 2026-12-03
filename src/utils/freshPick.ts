/**
 * Sceglie le domande di un giro dando la precedenza a quelle mai viste, cosi' chi gioca spesso non incontra sempre le stesse.
 * Solo logica pura (nessun modulo nativo).
 *
 *  - Prima i mai visti, in ordine casuale.
 *  - Quando non bastano, si completa con quelli visti da piu' tempo (la meta' piu' vecchia dell'elenco, mescolata),
 *    cosi' finito il contenuto si ricomincia senza ripetere subito le ultime domande.
 */
type WithId = { id: string };

/** `seen`: codici gia' visti, dal meno al piu' recente. */
export function pickFresh<T extends WithId>(pool: T[], seen: string[], count: number, shuffle: <U>(items: U[]) => U[]): T[] {
  const order = new Map(seen.map((id, index) => [id, index]));
  const unseen = shuffle(pool.filter((item) => !order.has(item.id)));
  if (unseen.length >= count) return unseen.slice(0, count);
  const missing = count - unseen.length;
  const seenItems = pool.filter((item) => order.has(item.id)).sort((a, b) => (order.get(a.id) as number) - (order.get(b.id) as number));
  // La meta' piu' vecchia (almeno il doppio di quelli che servono) e poi si mescola: i giri non escono sempre uguali.
  const oldest = seenItems.slice(0, Math.max(missing * 2, Math.ceil(seenItems.length / 2)));
  return [...unseen, ...shuffle(oldest).slice(0, missing)];
}

/** Aggiunge i codici appena usciti in fondo all'elenco (i piu' recenti), senza doppioni e con un tetto di lunghezza. */
export function markSeenIds(seen: string[], ids: string[], max = 4000): string[] {
  const fresh = new Set(ids);
  return [...seen.filter((id) => !fresh.has(id)), ...ids].slice(-max);
}
