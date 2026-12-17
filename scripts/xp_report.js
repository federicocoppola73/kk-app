/**
 * Report degli XP guadagnati per fonte e per giocatore (partite, sfide del giorno, missioni, carte e album, tornei, duelli).
 * Non tocca l'app e non scrive nulla su Firestore: legge solo i dati gia' presenti.
 *
 * Uso (dalla cartella del progetto, dopo `cd functions && npm install`):
 *   node scripts/xp_report.js <chiave.json> [--since 2026-12-01] [--exclude uid1,uid2] [--csv giocatori.csv] [--json]
 *
 *   --since    conta solo da quella data in poi (ora di Roma)
 *   --exclude  ignora questi giocatori (uid, separati da virgola): account di prova, tuoi, ecc.
 *   --csv      scrive anche la tabella per giocatore in un file CSV (si apre con Excel)
 *   --json     stampa tutto in formato JSON invece della tabella
 *
 * La chiave si scarica da Firebase > Impostazioni progetto > Account di servizio > Genera nuova chiave privata.
 * Tienila fuori dal repository.
 *
 * Note:
 * - Le partite non salvano gli XP: si ricalcolano dalle risposte giuste con la stessa tabella dell'app (esatto).
 * - Il premio di accesso giornaliero (1/2/3/6/10 XP) non e' ricostruibile: e' escluso. "diff" = XP del profilo meno XP tracciati
 *   (accessi, bonus senza data, duelli non ancora registrati e simili).
 * - Costo: una lettura Firestore per ogni utente, risultato, bonus e duello.
 */
const fs = require('fs');
const path = require('path');
const admin = require(path.join(__dirname, '..', 'functions', 'node_modules', 'firebase-admin'));

const args = process.argv.slice(2);
const opt = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : null; };
const keyPath = args.find((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1].startsWith('--') && args[i - 1] !== '--json'));
const sinceArg = opt('--since');
const since = sinceArg ? new Date(`${sinceArg}T00:00:00+01:00`) : null;
const excluded = new Set((opt('--exclude') || '').split(',').map((s) => s.trim()).filter(Boolean));
const csvPath = opt('--csv');
const asJson = args.includes('--json');
if (!keyPath) {
  console.error('Uso: node scripts/xp_report.js <chiave.json> [--since AAAA-MM-GG] [--exclude uid1,uid2] [--csv file.csv] [--json]');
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
const FIELDS = ['partite', 'sfide', 'missioni', 'carte', 'torneoWeekend', 'torneoSettimana', 'altri', 'duelliVinti', 'duelliPersi'];
const LABEL = { partite: 'partite', sfide: 'sfide del giorno', missioni: 'missioni settimanali', carte: 'carte e album', torneoWeekend: 'torneo weekend', torneoSettimana: 'torneo settimana', altri: 'altri bonus', duelliVinti: 'duelli vinti', duelliPersi: 'duelli persi' };

(async () => {
  const players = {};
  const player = (uid) => (players[uid] ||= { uid, nickname: '', profileXp: null, games: 0, perMode: {}, ...Object.fromEntries(FIELDS.map((f) => [f, { xp: 0, count: 0 }])) });
  const ok = (uid) => !!uid && !excluded.has(uid);
  const perKind = {};

  const users = await db.collection('users').get();
  for (const doc of users.docs) {
    if (!ok(doc.id)) continue;
    const d = doc.data();
    const p = player(doc.id);
    p.nickname = typeof d.nickname === 'string' ? d.nickname : '';
    p.profileXp = typeof d.xp === 'number' ? d.xp : null;
  }

  const results = await db.collectionGroup('results').get();
  for (const doc of results.docs) {
    const d = doc.data();
    const uid = doc.ref.parent.parent && doc.ref.parent.parent.id;
    if (!ok(uid) || !inRange(d.completedAt) || typeof d.correctAnswers !== 'number') continue;
    const xp = quizXp(d.correctAnswers);
    const p = player(uid);
    p.partite.xp += xp; p.partite.count += 1; p.games += 1;
    const m = (p.perMode[d.mode] ||= { xp: 0, count: 0 });
    m.xp += xp; m.count += 1;
  }

  const bonuses = await db.collectionGroup('bonuses').get();
  for (const doc of bonuses.docs) {
    const d = doc.data();
    const uid = doc.ref.parent.parent && doc.ref.parent.parent.id;
    if (!ok(uid) || !inRange(d.createdAt) || typeof d.xp !== 'number') continue;
    const field = d.kind === 'daily' ? 'sfide' : d.kind === 'weekly' ? 'missioni' : d.kind === 'card' ? 'carte'
      : d.kind === 'tournament' ? (String(d.periodId || '').startsWith('week_') ? 'torneoSettimana' : 'torneoWeekend') : 'altri';
    const p = player(uid);
    p[field].xp += d.xp; p[field].count += 1;
    const k = (perKind[d.kind || '(senza tipo)'] ||= { xp: 0, count: 0, valori: {} });
    k.xp += d.xp; k.count += 1; k.valori[d.xp] = (k.valori[d.xp] || 0) + 1;
  }

  const duels = await db.collection('duels').get();
  for (const doc of duels.docs) {
    const d = doc.data();
    if (!d.xpSettled || !d.xpDelta || !inRange(d.xpSettledAt)) continue;
    const winnerUid = d.winner === 'challenger' ? d.challengerUid : d.winner === 'opponent' ? d.opponentUid : null;
    const loserUid = d.winner === 'challenger' ? d.opponentUid : d.winner === 'opponent' ? d.challengerUid : null;
    if (ok(winnerUid) && typeof d.xpDelta.winner === 'number' && d.xpDelta.winner > 0) { const p = player(winnerUid); p.duelliVinti.xp += d.xpDelta.winner; p.duelliVinti.count += 1; }
    if (ok(loserUid) && typeof d.xpDelta.loser === 'number' && d.xpDelta.loser < 0) { const p = player(loserUid); p.duelliPersi.xp += d.xpDelta.loser; p.duelliPersi.count += 1; }
  }

  const list = Object.values(players).filter((p) => p.games > 0 || FIELDS.some((f) => p[f].count > 0));
  for (const p of list) {
    p.duelliNetti = p.duelliVinti.xp + p.duelliPersi.xp;
    p.tracciato = FIELDS.reduce((sum, f) => sum + p[f].xp, 0);
    p.diff = p.profileXp === null ? null : p.profileXp - p.tracciato;
  }
  list.sort((a, b) => b.tracciato - a.tracciato);

  const totals = Object.fromEntries(FIELDS.map((f) => [f, { xp: list.reduce((s, p) => s + p[f].xp, 0), count: list.reduce((s, p) => s + p[f].count, 0) }]));
  const created = FIELDS.filter((f) => f !== 'duelliVinti' && f !== 'duelliPersi').reduce((s, f) => s + totals[f].xp, 0);
  const label = since ? sinceArg : 'sempre';

  if (csvPath) {
    const head = ['nickname', 'uid', 'partite', ...FIELDS.map((f) => `xp_${f}`), 'xp_tracciati', 'xp_profilo', 'diff'];
    const q = (v) => `"${String(v).replace(/"/g, '""')}"`;
    const rows = list.map((p) => [q(p.nickname), p.uid, p.games, ...FIELDS.map((f) => p[f].xp), p.tracciato, p.profileXp ?? '', p.diff ?? ''].join(';'));
    fs.writeFileSync(csvPath, [head.join(';'), ...rows].join('\n'), 'utf8');
  }
  if (asJson) { console.log(JSON.stringify({ da: label, esclusi: [...excluded], giocatori: list, totali: totals, perTipoDiBonus: perKind }, null, 2)); return; }

  const n = (v, w) => String(v).padStart(w);
  console.log(`XP per fonte (da: ${label}) · giocatori attivi: ${list.length}${excluded.size ? ` · esclusi: ${excluded.size}` : ''}`);
  console.log('fonte'.padEnd(22), n('XP', 8), n('eventi', 7), n('quota', 7));
  for (const f of FIELDS) {
    const t = totals[f];
    console.log(LABEL[f].padEnd(22), n(t.xp, 8), n(t.count, 7), n(created > 0 && t.xp > 0 && f !== 'duelliVinti' ? `${((t.xp / created) * 100).toFixed(1)}%` : '-', 7));
  }
  console.log('-'.repeat(46));
  console.log('XP nuovi (senza duelli)'.padEnd(22), n(created, 8));

  console.log('\nPer giocatore (XP tracciati; i duelli si compensano tra giocatori):');
  console.log('giocatore'.padEnd(20), n('partite', 7), n('XP part.', 8), n('sfide', 6), n('miss.', 6), n('carte', 6), n('torn.', 6), n('duelli', 7), n('TOT', 6), n('profilo', 8), n('diff', 6));
  for (const p of list) {
    const name = (p.nickname || p.uid).slice(0, 19);
    console.log(name.padEnd(20), n(p.games, 7), n(p.partite.xp, 8), n(p.sfide.xp, 6), n(p.missioni.xp, 6), n(p.carte.xp, 6), n(p.torneoWeekend.xp + p.torneoSettimana.xp, 6), n(p.duelliNetti, 7), n(p.tracciato, 6), n(p.profileXp ?? '-', 8), n(p.diff ?? '-', 6));
  }
  const sum = list.reduce((s, p) => s + p.tracciato, 0);
  if (list.length) {
    const xs = list.map((p) => p.tracciato);
    console.log(`\nMassimo ${xs[0]} XP, mediana ${xs[Math.floor(xs.length / 2)]}, minimo ${xs[xs.length - 1]}. Il primo ha il ${((xs[0] / Math.max(1, sum)) * 100).toFixed(0)}% degli XP tracciati.`);
  }

  console.log('\nPartite per modalita\':');
  const modes = {};
  for (const p of list) for (const [m, v] of Object.entries(p.perMode)) { const t = (modes[m] ||= { xp: 0, count: 0 }); t.xp += v.xp; t.count += v.count; }
  for (const [m, v] of Object.entries(modes).sort((a, b) => b[1].xp - a[1].xp)) console.log(' ', m.padEnd(16), n(v.xp, 7), `XP in ${v.count} partite (media ${(v.xp / v.count).toFixed(1)})`);

  console.log('\nBonus per tipo (xp x quante volte):');
  for (const [kind, k] of Object.entries(perKind)) console.log(' ', kind.padEnd(14), n(k.xp, 7), `XP in ${k.count} bonus ->`, Object.entries(k.valori).map(([v, c]) => `${v}x${c}`).join(' '));
  if (csvPath) console.log(`\nTabella per giocatore salvata in ${csvPath}`);
})().catch((e) => { console.error(e); process.exit(1); });
