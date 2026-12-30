'use strict';
/* node test.js            rules, odds and data checks
   node test.js play N     N million hands played by the trainer's own advice, on this one core */
const assert = require('assert'), fs = require('fs'), C = require('./engine.js'), D = require('./data.js');
const mode = process.argv[2] || 'check';
if (mode === 'check') {
  let sum = 0; for (let r = 1; r <= 13; r++) sum += 4 * C.tag(r); assert.strictEqual(sum, 0);
  assert.deepStrictEqual([1, 2, 6, 7, 9, 10, 11, 13].map(C.tag), [-1, 1, 1, 0, 0, -1, -1, -1]);
  assert.strictEqual(C.trueCount(5, 2), 2); assert.strictEqual(C.trueCount(-3, 2), -2); assert.strictEqual(C.trueCount(6, 3), 2); assert.strictEqual(C.halfDecks(312), 6); assert.strictEqual(C.halfDecks(5), 0.5);
  assert.deepStrictEqual([-3, 0, 1, 2, 3, 4, 9].map(C.units), [1, 1, 2, 4, 6, 8, 8]);
  let n = 0, close = 0;
  for (const h17 of [false, true]) for (let up = 1; up <= 10; up++) {
    const d = C.dealerOdds(up, C.mix(0), h17); assert(Math.abs(d.reduce((a, x) => a + x, 0) - 1) < 1e-9);
    for (let a = 1; a <= 10; a++) for (let b = a; b <= 10; b++) {
      const h = C.handInfo([a, b]); if (h.bj) continue; const o = { h17, canDouble: true, canSplit: true }, e = C.odds([a, b], up, 0, o).ev, act = C.basic(h, up, o), best = Math.max(...Object.values(e).filter(x => x !== null)); n++;
      // Basic strategy must be the best play by the calculator too, or within a hair of it.
      if (e[act] < best - 1e-9) { close++; assert(best - e[act] < 0.02, `${a},${b} v ${up} h17=${h17}: ${act} ${e[act]} best ${best} ${JSON.stringify(e)}`); }
      for (let tc = -8; tc <= 10; tc++) { const r = C.best(h, up, o, tc), x = C.why(h, up, r, tc); assert(x.length > 20 && !/undefined|NaN/.test(x)); const ev = C.odds([a, b], up, tc, o).ev; if (r.ix) assert(Math.max(ev.H, ev.S, ev.D) - ev[r.act] < 0.035, `index ${a},${b} v ${up} tc ${tc} ${r.act} ${JSON.stringify(ev)}`); }
    } }
  console.log(`${n} hands: basic strategy agrees with the odds calculator (${close} near ties)`);
  for (const f of ['s17', 'h17']) { const p = `sim/out/index_${f}.json`; if (!fs.existsSync(p)) continue; let worst = 0;
    for (const x of JSON.parse(fs.readFileSync(p))) { const [t, u] = x.play.split('v'), up = u === 'A' ? 1 : +u, ix = C.INDEX[f].find(i => i[0] === +t && i[1] === up); if (!ix) continue;
      for (const [k, v] of Object.entries(x.bins)) if (Math.abs(+k) <= 7 && v[0] > 1e5) { const gain = v[1], sayDev = +k >= ix[2]; const loss = sayDev ? -gain : gain; if (loss > 2 * v[2]) worst = Math.max(worst, loss * v[0] / 4e9 * 1e4); assert(loss < 0.012 + 3 * v[2], `${f} ${x.play} at ${k}: advice loses ${loss}`); } }
    console.log(`${f}: every count-based play is right, or within about a cent per dollar, in the simulated hands`); }
  assert.strictEqual(Object.keys(D.bins).length, 48); for (const b of Object.values(D.bins)) { assert.strictEqual(b.length, 21); assert(Math.abs(b.reduce((a, x) => a + x[0], 0) - 1) < 0.001); assert(b.every(x => x.every(Number.isFinite))); }
  assert.strictEqual(Object.keys(D.rules).length, 48); console.log('data ok');
} else {
  const N = +process.argv[3] * 1e6, BUF = 65536, buf = new Uint32Array(BUF); let bi = BUF; const rnd = n => { if (bi >= BUF) { for (let i = 0; i < BUF; i += 16384) crypto.getRandomValues(buf.subarray(i, i + 16384)); bi = 0; } return Math.floor(buf[bi++] / 4294967296 * n); };
  let cards = [], pos = 1e9, rc = 0, w = 0, q = 0, b = 0, flat = 0; for (let i = 0; i < 312; i++) cards.push(i % 13 + 1);
  const draw = () => { const j = pos + rnd(312 - pos), c = cards[j]; cards[j] = cards[pos]; cards[pos++] = c; return c; }, see = () => { const c = draw(); rc += C.tag(c); return c; }, tcNow = () => C.trueCount(rc, C.halfDecks(312 - pos));
  for (let k = 0; k < N; k++) {
    if (pos >= 234) { pos = 0; rc = 0; }
    const bet = C.units(tcNow()), p1 = see(), up = C.val(see()), upr = cards[pos - 1], p2 = see(), hole = draw(); let net = 0;
    const me = C.handInfo([p1, p2]), dl = C.handInfo([upr, hole]);
    if (up === 1 && tcNow() >= C.INSURE_AT) net += dl.bj ? 1 : -0.5;
    if (me.bj || dl.bj) { net += me.bj && dl.bj ? 0 : me.bj ? 1.5 : -1; rc += C.tag(hole); }
    else {
      const hs = [{ c: [p1, p2], bet: 1 }];
      for (let i = 0; i < hs.length; i++) { const h = hs[i]; if (h.c.length === 1) h.c.push(see());
        while (!h.done) { const v = C.handInfo(h.c); if (v.total >= 21) break; const a = C.best(v, up, { h17: false, canDouble: h.c.length === 2, canSplit: v.pair && hs.length < 4 }, tcNow()).act; if (a === 'S') break; if (a === 'H') { h.c.push(see()); continue; } if (a === 'D') { h.bet = 2; h.c.push(see()); break; } const ace = h.c[0] === 1; hs.splice(i + 1, 0, { c: [h.c.pop()], bet: 1, done: ace }); h.done = ace; h.c.push(see()); } }
      rc += C.tag(hole); const d = [upr, hole]; let dt = C.handInfo(d).total; const live = hs.some(h => C.handInfo(h.c).total <= 21); while (live && dt < 17) { d.push(see()); dt = C.handInfo(d).total; }
      for (const h of hs) { const t = C.handInfo(h.c).total; net += t > 21 ? -h.bet : dt > 21 || t > dt ? h.bet : t < dt ? -h.bet : 0; } }
    w += bet * net; q += bet * bet * net * net; b += bet; flat += net; }
  console.log(JSON.stringify({ n: N, w, q, b, flat }));
}
