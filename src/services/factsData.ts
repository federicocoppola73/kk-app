/**
 * Fatti del giorno scaricati dal repository dati (cartella generated/fatti-del-giorno), come gli altri dati:
 * si aggiungono o si correggono senza una nuova versione dell'app. Senza rete o con un file rovinato
 * si usano i fatti inclusi nel codice (todayInFootball.ts, dailyFacts.ts, oggi.json).
 */
import { createDownloadedStore } from './downloadedData';
import type { AutoFacts, DailyFactLike, HandFact } from '../data/factOfDay';

export type FactsFile = { hand: HandFact[]; daily: DailyFactLike[]; auto: AutoFacts };

const store = createDownloadedStore<FactsFile>({
  folder: 'fatti-del-giorno',
  build: async (read) => {
    const f = await read<FactsFile>('fatti.json');
    const ok = !!f && Array.isArray(f.hand) && Array.isArray(f.daily) && !!f.auto && typeof f.auto === 'object' && !Array.isArray(f.auto);
    return ok ? f : null;
  },
});

/** All'avvio dell'app: carica i fatti gia' sul telefono e controlla se ce ne sono di nuovi. */
export const prepareFacts = () => store.prepare();
/** I fatti scaricati, se gia' caricati (altrimenti null: si usano quelli inclusi nell'app). */
export const getFacts = () => store.get();
