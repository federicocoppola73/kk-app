/**
 * Report degli XP guadagnati per fonte (partite, sfide del giorno, carte e album, tornei weekend/settimana, duelli).
 * Non tocca l'app e non scrive nulla: legge solo i dati gia' presenti su Firestore.
 *
 * Uso (dalla cartella del progetto, dopo `cd functions && npm install`):
 *   node scripts/xp_report.js <chiave-account-di-servizio.json> [--since 2026-12-01] [--json]
 *
 * La chiave si scarica da Firebase > Impostazioni progetto > Account di servizio > Genera nuova chiave privata.
 * Non metterla mai nel repository.
 *
 * Note:
 * - Le partite non salvano gli XP: si ricalcolano dalle risposte giuste con la stessa tabella dell'app.
 * - Il premio di accesso giornaliero (1/2/3/6/10 XP) non e' ricostruibile (viene sovrascritto ogni giorno): vale al massimo
 *   37 XP a settimana per giocatore e qui e' escluso.
 * - Costo: una lettura Firestore per ogni risultato, bonus e duello (con pochi utenti e' trascurabile).
 */
const path = require('path');
const admin = require(path.join(__dirname, '..', 'functions', 'node_modules', 'firebase-admin'));

const args = process.argv.slice(2);
const keyPath = args.find((a) => !a.startsWith('--'));
const sinceIdx = args.indexOf('--since');
const since = sinceIdx >= 0 ? new Date(`${args[sinceIdx + 1]}T00:00:00+01:00`) : null;
const asJson = args.includes('--json');
if (!keyPath) {
  console.error('Uso: node scripts/xp_report.js <chiave.json> [--since AAAA-MM-GG] [--json]');
  process.exit(1);
}
admin.initializeApp({ credential: admin.credential.cert(require(path.resolve(keyPath))) });
const db = admin.firestore();

/** Stessa tabella di calculateQuizXp() nell'app. */
const quizXp = (c) => (c <= 2 ? 5 : c <= 4 ? 10 : c <= 6 ? 15 : c <= 8 ? 20 : c === 9 ? 30 : 40);
const inRange = (ts) => {
  if (!since) return true;
  const d = ts && typeof ts.toDate === 'function' ? ts.toDate() : null;
  return !!d && d >= since;
};

(async () => {
  const sources = {
    partite: { xp: 0, count: 0, perMode: {} },
    sfideDelGiorno: { xp: 0, count: 0 },
    carteEAlbum: { xp: 0, count: 0 },
    torneoWeekend: { xp: 0, count: 0, perPlace: { 1: 0, 2: 0, 3: 0 } },
    torneoSettimana: { xp: 0, count: 0, perPlace: { 1: 0, 2: 0, 3: 0 } },
    altriBonus: { xp: 0, count: 0 },
    duelliVinti: { xp: 0, count: 0 },
    duelliPersi: { xp: 0, count: 0 },
  };
  const users = new Set();
  const perUser = {};
  const perKind = {};
  const addUser = (uid, xp) => { if (uid) perUser[uid] = (perUser[uid] || 0) + xp; };

  const results = await db.collectionGroup('results').get();
  for (const doc of results.docs) {
    const d = doc.data();
    if (!inRange(d.completedAt) || typeof d.correctAnswers !== 'number') continue;
    const uid = doc.ref.parent.parent && doc.ref.parent.parent.id;
    if (uid) users.add(uid);
    const xp = quizXp(d.correctAnswers);
    sources.partite.xp += xp;
    addUser(uid, xp);
    sources.partite.count += 1;
    const m = (sources.partite.perMode[d.mode] ||= { xp: 0, count: 0 });
    m.xp += xp;
    m.count += 1;
  }

  const bonuses = await db.collectionGroup('bonuses').get();
  for (const doc of bonuses.docs) {
    const d = doc.data();
    if (!inRange(d.createdAt) || typeof d.xp !== 'number') continue;
    let bucket;
    if (d.kind === 'daily') bucket = sources.sfideDelGiorno;
    else if (d.kind === 'card') bucket = sources.carteEAlbum;
    else if (d.kind === 'tournament') bucket = String(d.periodId || '').startsWith('week_') ? sources.torneoSettimana : sources.torneoWeekend;
    else bucket = sources.altriBonus;
    bucket.xp += d.xp;
    bucket.count += 1;
    addUser(doc.ref.parent.parent && doc.ref.parent.parent.id, d.xp);
    const k = (perKind[d.kind || '(senza tipo)'] ||= { xp: 0, count: 0, valori: {} });
    k.xp += d.xp; k.count += 1; k.valori[d.xp] = (k.valori[d.xp] || 0) + 1;
    if (bucket.perPlace && bucket.perPlace[d.place] !== undefined) bucket.perPlace[d.place] += d.xp;
  }

  const duels = await db.collection('duels').get();
  for (const doc of duels.docs) {
    const d = doc.data();
    if (!d.xpSettled || !d.xpDelta || !inRange(d.xpSettledAt)) continue;
    if (typeof d.xpDelta.winner === 'number' && d.xpDelta.winner > 0) { sources.duelliVinti.xp += d.xpDelta.winner; sources.duelliVinti.count += 1; }
    if (typeof d.xpDelta.loser === 'number' && d.xpDelta.loser < 0) { sources.duelliPersi.xp += d.xpDelta.loser; sources.duelliPersi.count += 1; }
  }

  const total = Object.values(sources).reduce((sum, s) => sum + (s.xp > 0 ? s.xp : 0), 0);
  const earners = Object.values(perUser).sort((a, b) => b - a);
  const report = { perTipoDiBonus: perKind, xpPerGiocatore: earners, da: since ? since.toISOString().slice(0, 10) : 'sempre', giocatoriConPartite: users.size, xpGuadagnatiTotali: total, fonti: sources };
  if (asJson) { console.log(JSON.stringify(report, null, 2)); return; }

  const pct = (xp) => (total > 0 && xp > 0 ? `${((xp / total) * 100).toFixed(1)}%` : '-');
  console.log(`XP per fonte (da: ${report.da}) · giocatori con partite: ${users.size}`);
  console.log('fonte'.padEnd(22), 'XP'.padStart(9), 'eventi'.padStart(8), 'quota'.padStart(8));
  for (const [name, s] of Object.entries(sources)) console.log(name.padEnd(22), String(s.xp).padStart(9), String(s.count).padStart(8), pct(s.xp).padStart(8));
  console.log('-'.repeat(49));
  console.log('totale guadagnato'.padEnd(22), String(total).padStart(9));
  console.log('\nPartite per modalita\':');
  for (const [mode, m] of Object.entries(sources.partite.perMode).sort((a, b) => b[1].xp - a[1].xp)) console.log(' ', mode.padEnd(16), String(m.xp).padStart(8), `XP in ${m.count} partite (media ${(m.xp / m.count).toFixed(1)})`);
  if (users.size > 0) console.log(`\nMedia per giocatore: ${(total / users.size).toFixed(0)} XP. Media per partita: ${(sources.partite.xp / Math.max(1, sources.partite.count)).toFixed(1)} XP.`);
  console.log('\nBonus per tipo (xp: quante volte):');
  for (const [kind, k] of Object.entries(perKind)) console.log(' ', kind.padEnd(14), String(k.xp).padStart(7), `XP in ${k.count} bonus ->`, Object.entries(k.valori).map(([v, n]) => `${v}x${n}`).join(' '));
  if (earners.length) {
    const median = earners[Math.floor(earners.length / 2)];
    console.log(`\nXP per giocatore (partite + bonus): massimo ${earners[0]}, mediana ${median}, minimo ${earners[earners.length - 1]}. Primi 5: ${earners.slice(0, 5).join(', ')}.`);
    console.log(`Il primo giocatore ha il ${((earners[0] / Math.max(1, earners.reduce((a, b) => a + b, 0))) * 100).toFixed(0)}% degli XP.`);
  }
  console.log('\nTornei, XP per posizione (1°/2°/3°):');
  console.log('  weekend  ', Object.values(sources.torneoWeekend.perPlace).join(' / '));
  console.log('  settimana', Object.values(sources.torneoSettimana.perPlace).join(' / '));
})().catch((e) => { console.error(e); process.exit(1); });
