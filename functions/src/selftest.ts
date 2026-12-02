import assert from 'node:assert/strict';
import { applyDuelXp, isAbandoned, planDuelXp } from './duels';
import { levelFromXp } from './level';
import { lastFinishedPeriods, prizesFor, topThree } from './periods';

// Livelli: 1-5 costano 200 XP, 6-10 costano 250.
assert.equal(levelFromXp(0), 1);
assert.equal(levelFromXp(199), 1);
assert.equal(levelFromXp(200), 2);
assert.equal(levelFromXp(1000), 6);
assert.equal(levelFromXp(1250), 7);

// Lunedì 7 dicembre 2026 00:15 a Roma (= domenica 6 alle 23:15 UTC): conclusi weekend 5-6 dicembre e settimana dal 30 novembre.
assert.deepEqual(lastFinishedPeriods(new Date('2026-12-06T23:15:00Z')), { weekId: 'week_2026-11-30', weekendId: 'weekend_2026-12-05' });
// Qualsiasi giorno successivo della stessa settimana dà lo stesso risultato.
assert.deepEqual(lastFinishedPeriods(new Date('2026-12-09T10:00:00Z')), { weekId: 'week_2026-11-30', weekendId: 'weekend_2026-12-05' });
// Cambio d'anno: lunedì 4 gennaio 2027.
assert.deepEqual(lastFinishedPeriods(new Date('2027-01-04T00:15:00+01:00')), { weekId: 'week_2026-12-28', weekendId: 'weekend_2027-01-02' });

// Classifica: a parità vince chi ha raggiunto prima il punteggio; punteggi a zero non premiati.
const top = topThree([
  { uid: 'a', score: 300, updatedMs: 5 }, { uid: 'b', score: 500, updatedMs: 9 }, { uid: 'c', score: 300, updatedMs: 2 },
  { uid: 'd', score: 100, updatedMs: 1 }, { uid: 'e', score: 0, updatedMs: 0 },
]);
assert.deepEqual(top.map((t) => [t.uid, t.place, t.xp]), [['b', 1, 100], ['c', 2, 50], ['a', 3, 20]]);
assert.equal(topThree([{ uid: 'z', score: 0, updatedMs: 0 }]).length, 0);
// Premi diversi: weekend 100/50/20, settimana 250/125/50.
assert.deepEqual(prizesFor('weekend_2026-12-05'), [100, 50, 20]);
assert.deepEqual(prizesFor('week_2026-11-30'), [250, 125, 50]);
assert.deepEqual(topThree([{ uid: 'a', score: 9, updatedMs: 1 }, { uid: 'b', score: 8, updatedMs: 1 }], prizesFor('week_2026-11-30')).map((t) => t.xp), [250, 125]);
// Duelli: vince chi ha il risultato migliore, in pareggio nessun trasferimento.
const base = { status: 'finished', stake: 30, challengerUid: 'a', opponentUid: 'b' };
assert.deepEqual(planDuelXp({ ...base, winner: 'challenger' }), { winnerUid: 'a', loserUid: 'b', stake: 30 });
assert.deepEqual(planDuelXp({ ...base, winner: 'opponent' }), { winnerUid: 'b', loserUid: 'a', stake: 30 });
assert.equal(planDuelXp({ ...base, winner: 'draw' }), 'no-transfer');
assert.equal(planDuelXp({ ...base, status: 'pending', winner: 'challenger' }), 'no-transfer');
assert.equal(planDuelXp({ ...base, stake: 99, winner: 'challenger' }), 'no-transfer');
assert.equal(planDuelXp({ ...base, opponentUid: 'a', winner: 'challenger' }), 'no-transfer');
// Il perdente non scende sotto zero, il vincitore prende l'intera posta.
assert.deepEqual(applyDuelXp(100, 200, 30), { winnerXp: 130, loserXp: 170, lost: 30 });
assert.deepEqual(applyDuelXp(100, 10, 30), { winnerXp: 130, loserXp: 0, lost: 10 });
assert.deepEqual(applyDuelXp(0, null, 50), { winnerXp: 50, loserXp: null, lost: 0 });
// Sfida aperta e non finita: dopo 30 minuti è sconfitta d'ufficio, non prima; chi ha già finito o non ha aperto no.
const t0 = 1_000_000_000_000;
assert.equal(isAbandoned({ status: 'pending', opponentStartedMs: t0 }, t0 + 29 * 60000), false);
assert.equal(isAbandoned({ status: 'pending', opponentStartedMs: t0 }, t0 + 30 * 60000), true);
assert.equal(isAbandoned({ status: 'pending', opponentStartedMs: null }, t0 + 99 * 60000), false);
assert.equal(isAbandoned({ status: 'finished', opponentStartedMs: t0 }, t0 + 99 * 60000), false);
assert.equal(isAbandoned({ status: 'pending', opponentStartedMs: t0, opponentResult: { correct: 3, points: 100 } }, t0 + 99 * 60000), false);
console.log('selftest ok');
