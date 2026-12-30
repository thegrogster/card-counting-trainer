'use strict';
/* Card counting trainer: rules, strategy, reasons and odds. No screen code.
   Ranks are 1 to 13 (ace low); values are 1 to 10. Strategy covers 6 or 8 decks, double after split. */
(function (root) {
  const val = r => Math.min(r, 10);
  const tag = r => { const v = val(r); return v >= 2 && v <= 6 ? 1 : v >= 7 && v <= 9 ? 0 : -1; };
  const upName = v => v === 1 ? 'ace' : String(v);
  const aUp = v => (v === 1 || v === 8 ? 'an ' : 'a ') + upName(v);
  const signed = n => n > 0 ? '+' + n : n < 0 ? '−' + -n : '0';

  function handInfo(ranks) {
    let t = 0, ace = false;
    for (const r of ranks) { t += val(r); if (r === 1) ace = true; }
    const soft = ace && t <= 11;
    return { total: soft ? t + 10 : t, soft, pair: ranks.length === 2 && val(ranks[0]) === val(ranks[1]) ? val(ranks[0]) : 0, bj: ranks.length === 2 && soft && t === 11 };
  }

  /* Basic strategy. Returns H, S, D or P. */
  function basic(h, up, o) {
    const { total: t, soft, pair: p } = h, inn = (a, b) => up >= a && up <= b;
    if (p && o.canSplit) {
      if (p === 1 || p === 8) return 'P';
      if (p === 9 && (inn(2, 6) || up === 8 || up === 9)) return 'P';
      if ((p === 7 || p === 2 || p === 3) && inn(2, 7)) return 'P';
      if (p === 6 && inn(2, 6)) return 'P';
      if (p === 4 && inn(5, 6)) return 'P';
    }
    if (soft) {
      if (o.canDouble && ((t <= 14 && inn(5, 6) && t >= 13) || ((t === 15 || t === 16) && inn(4, 6)) || (t === 17 && inn(3, 6)) || (t === 18 && (inn(3, 6) || (o.h17 && up === 2))) || (t === 19 && o.h17 && up === 6))) return 'D';
      return t >= 19 || (t === 18 && inn(2, 8)) ? 'S' : 'H';
    }
    if (o.canDouble && ((t === 9 && inn(3, 6)) || (t === 10 && inn(2, 9)) || (t === 11 && (up !== 1 || o.h17)))) return 'D';
    if (t >= 17) return 'S';
    if (t >= 13) return inn(2, 6) ? 'S' : 'H';
    if (t === 12) return inn(4, 6) ? 'S' : 'H';
    return 'H';
  }

  /* Plays that change with the true count: at or above `at` use `hi`, below it use `lo`.
     Order is roughly by how much each one is worth. Checked by simulation; see sim/. */
  const INDEX = {
    s17: [[16, 10, 0, 'S', 'H'], [15, 10, 4, 'S', 'H'], [10, 10, 4, 'D', 'H'], [12, 3, 2, 'S', 'H'], [12, 2, 3, 'S', 'H'], [11, 1, 1, 'D', 'H'], [9, 2, 1, 'D', 'H'], [10, 1, 4, 'D', 'H'], [9, 7, 3, 'D', 'H'], [16, 9, 5, 'S', 'H'], [13, 2, -1, 'S', 'H'], [12, 4, 0, 'S', 'H'], [12, 5, -2, 'S', 'H'], [12, 6, -1, 'S', 'H'], [13, 3, -2, 'S', 'H']],
    h17: [[16, 10, 0, 'S', 'H'], [15, 10, 4, 'S', 'H'], [10, 10, 4, 'D', 'H'], [12, 3, 2, 'S', 'H'], [12, 2, 3, 'S', 'H'], [11, 1, -1, 'D', 'H'], [9, 2, 1, 'D', 'H'], [10, 1, 3, 'D', 'H'], [9, 7, 3, 'D', 'H'], [16, 9, 5, 'S', 'H'], [13, 2, -1, 'S', 'H'], [12, 4, 0, 'S', 'H'], [12, 5, -2, 'S', 'H'], [12, 6, -3, 'S', 'H'], [13, 3, -2, 'S', 'H']],
  };
  const INSURE_AT = 3;
  const findIndex = (h, up, o) => h.soft || h.total > 16 ? null : INDEX[o.h17 ? 'h17' : 's17'].find(x => x[0] === h.total && x[1] === up && ((x[3] !== 'D' && x[4] !== 'D') || o.canDouble)) || null;

  // The best play at this true count. `index` false sticks to basic strategy.
  function best(h, up, o, tc, index = true) {
    const b = basic(h, up, o);
    if (!index || b === 'P' || tc == null) return { act: b, basic: b, ix: null };
    const ix = findIndex(h, up, o);
    return ix ? { act: tc >= ix[2] ? ix[3] : ix[4], basic: b, ix } : { act: b, basic: b, ix: null };
  }

  const VERB = { H: 'hit', S: 'stand', D: 'double', P: 'split' };
  const NAME = { H: 'Hit', S: 'Stand', D: 'Double', P: 'Split' };

  /* Why basic strategy says what it says, in plain words. */
  function whyBasic(h, up, act) {
    const { total: t, soft, pair: p } = h, weak = up >= 2 && up <= 6, u = aUp(up);
    if (act === 'P') {
      if (p === 1) return 'Two aces together make a clumsy 12. Apart, each one starts a hand with an 11, and a ten makes 21.';
      if (p === 8) return weak ? `16 is the worst total in the game. Two hands starting with 8 are far better, and the dealer's ${upName(up)} is weak.` : `16 is the worst total in the game. Splitting still loses more than it wins against ${u}, but it loses less than playing the 16.`;
      if (p === 9) return `18 is decent, but two hands starting with 9 make more against ${u}.`;
      if (p === 4) return `The dealer's ${upName(up)} is likely to bust, so it's worth having two hands out, each with a chance to double.`;
      return `The dealer's ${upName(up)} is ${weak ? 'weak and often busts' : 'beatable'}, so two fresh hands beat one hand of ${t}.`;
    }
    if (act === 'D') {
      if (soft) return `You can't bust with one more card, and the dealer's ${upName(up)} is weak. Get more money out while you're the favourite.`;
      return `${t} is a strong start: any ten gives you ${t + 10}. One card is usually all you need against ${u}, so double your money.`;
    }
    if (act === 'S') {
      if (soft) return t === 18 ? `18 holds up against ${u}. Drawing would spoil it more often than it helps.` : `${t} is already strong. Leave it alone.`;
      if (t >= 17) return `Too many cards would bust ${t}. Even when it's a poor hand, hitting makes it worse.`;
      return `The dealer's ${upName(up)} is weak and busts often. Don't risk busting first with your ${t}.`;
    }
    if (soft) return t === 18 ? `18 isn't enough against ${u}. You can't bust with one card, so try to improve.` : `A soft ${t} can't bust with one card, so there's no harm in drawing.`;
    if (t <= 11) return `No single card can bust ${t}, so always take one.`;
    if (t === 12 && weak) return `Only a ten busts a 12, and ${u} doesn't bust quite often enough for you to sit and wait.`;
    return `The dealer's ${upName(up)} is strong and will usually finish with 17 or more. Your ${t} only wins if the dealer busts, so you have to try to improve.`;
  }
  function why(h, up, res, tc, name = 'true count') {
    if (!res.ix || res.act === res.basic) {
      const base = whyBasic(h, up, res.act);
      if (res.ix && Math.abs(tc - res.ix[2]) <= 2) return base + ` (This one changes with the count: ${VERB[res.ix[3]]} at a ${name} of ${signed(res.ix[2])} or more, otherwise ${VERB[res.ix[4]]}.)`;
      return base;
    }
    const at = signed(res.ix[2]), now = signed(tc);
    if (res.act === 'S') return `Basic strategy says ${VERB[res.basic]}, but the ${name} is ${now}. With this many tens left, a hit would bust you more often, and the dealer busts more often too. From ${at} up, standing is better.`;
    if (res.act === 'D') return `Basic strategy says ${VERB[res.basic]}, but the ${name} is ${now}. Extra tens and aces make your ${h.total} much stronger. From ${at} up, doubling is better.`;
    return `Basic strategy says ${VERB[res.basic]}, but the ${name} is ${now}. There are fewer tens left, so ${res.basic === 'D' ? 'your extra card is less likely to be the one you want' : 'hitting is safer than usual and the dealer busts less'}. Below ${at}, just hit.`;
  }

  /* Betting: minimum bets to put out at each true count. */
  const RAMP = [[4, 8], [3, 6], [2, 4], [1, 2]];
  const units = tc => (RAMP.find(r => tc >= r[0]) || [0, 1])[1];
  const trueCount = (rc, decksLeft) => Math.floor(rc / decksLeft + 1e-9);
  const halfDecks = cardsLeft => Math.max(0.5, Math.round(cardsLeft / 26) / 2);

  /* The three complete plans the trainer teaches. Each has card values, a starting number, bets, plays, insurance and
     a point where a shoe isn't worth staying in. Hi-Lo divides by the decks left. The other two start below zero
     instead (`start`), so the running count is used as it is, and 0 always means about the same as a Hi-Lo true
     count of +2. `scale` is how many points they count for each Hi-Lo point.
     Checked with `node test.js play N hilo|red7|big5 [decks] [leave]` and sim/plans.cpp. */
  const isRed = c => c.suit === 1 || c.suit === 2;
  const makePlan = p => Object.assign({
    units: n => (p.RAMP.find(r => n >= r[0]) || [0, 1])[1],
    now: (rc, left) => p.div ? trueCount(rc, left) : rc,
    eq: (rc, left) => p.div ? trueCount(rc, left) : Math.floor(2 + rc / left / p.scale + 1e-9),   // the matching Hi-Lo true count
    find: (h, up, o) => p.div ? findIndex(h, up, o) : h.soft || (o.h17 && h.total === 11 && up === 1) ? null : p.INDEX.find(x => x[0] === h.total && x[1] === up && (x[3] !== 'D' || o.canDouble)) || null,
    best(h, up, o, n, index = true) {
      if (p.div) return best(h, up, o, n, index);
      const b = basic(h, up, o), ix = index && b !== 'P' ? this.find(h, up, o) : null;
      return { act: ix ? (n >= ix[2] ? ix[3] : ix[4]) : b, basic: b, ix };
    },
  }, p);
  const PLANS = {
    hilo: makePlan({ id: 'hilo', name: 'Hi-Lo', count: 'true count', div: true, scale: 1, tag: c => tag(c.rank), start: () => 0, RAMP, INSURE_AT, INDEX: INDEX.s17, leaveAt: () => -2 }),
    red7: makePlan({ id: 'red7', name: 'Red 7', count: 'Red 7 count', scale: 1, tag: c => c.rank === 7 ? (isRed(c) ? 1 : 0) : tag(c.rank), start: d => -2 * d, RAMP: [[4, 8], [2, 6], [0, 4], [-2, 2]], INSURE_AT: 2, leaveAt: d => -2 * d - 4,
      INDEX: [[16, 10, -4, 'S', 'H'], [11, 1, -2, 'D', 'H'], [9, 2, -2, 'D', 'H'], [12, 3, 0, 'S', 'H'], [9, 7, 2, 'D', 'H'], [15, 10, 4, 'S', 'H'], [12, 2, 4, 'S', 'H'], [10, 10, 4, 'D', 'H'], [10, 1, 4, 'D', 'H']] }),
    big5: makePlan({ id: 'big5', name: 'Big Five', count: 'Big Five count', scale: 2, tag: c => [0, -2, 1, 2, 2, 3, 2, 1, 0, 0, -2][val(c.rank)], start: d => -4 * d, RAMP: [[8, 8], [4, 6], [0, 4], [-4, 2]], INSURE_AT: 8, leaveAt: d => -4 * d - 6,
      INDEX: [[16, 10, -8, 'S', 'H'], [11, 1, -4, 'D', 'H'], [9, 2, -4, 'D', 'H'], [12, 3, 0, 'S', 'H'], [9, 7, 4, 'D', 'H'], [15, 10, 8, 'S', 'H'], [12, 2, 8, 'S', 'H'], [10, 10, 8, 'D', 'H'], [10, 1, 8, 'D', 'H']] }),
  };

  /* Odds. The make-up of the remaining cards is estimated from the true count: each deck left is short
     tc/10 of a card in every low rank and long the same in aces and each kind of ten. */
  const mix = tc => { const t = Math.max(-15, Math.min(15, tc)), m = [0]; for (let v = 1; v <= 10; v++) m[v] = (v === 1 ? 4 + t / 10 : v <= 6 ? 4 - t / 10 : v <= 9 ? 4 : 16 + 0.4 * t) / 52; return m; };
  function dealerOdds(up, m, h17) {
    // Chances of the dealer finishing on 17..21 or busting (index 5), given no dealer blackjack.
    const memo = new Map();
    const go = (t, soft) => {
      const total = soft && t <= 11 ? t + 10 : t, isSoft = soft && t <= 11;
      if (total > 21) return [0, 0, 0, 0, 0, 1];
      if (total > 17 || (total === 17 && !(isSoft && h17))) { const r = [0, 0, 0, 0, 0, 0]; r[total - 17] = 1; return r; }
      const k = t * 2 + (soft ? 1 : 0); if (memo.has(k)) return memo.get(k);
      const r = [0, 0, 0, 0, 0, 0];
      for (let v = 1; v <= 10; v++) { const q = go(t + v, soft || v === 1); for (let i = 0; i < 6; i++) r[i] += m[v] * q[i]; }
      memo.set(k, r); return r;
    };
    const skip = up === 1 ? 10 : up === 10 ? 1 : 0, r = [0, 0, 0, 0, 0, 0], left = 1 - (skip ? m[skip] : 0);
    for (let v = 1; v <= 10; v++) if (v !== skip) { const q = go(up + v, up === 1 || v === 1); for (let i = 0; i < 6; i++) r[i] += m[v] / left * q[i]; }
    return r;
  }
  // Average result per $1 bet for each choice.
  function odds(ranks, up, tc, o) {
    const m = mix(tc), d = dealerOdds(up, m, o.h17), memoH = new Map();
    const stand = t => { if (t > 21) return -1; let e = d[5]; for (let i = 0; i < 5; i++) e += d[i] * Math.sign(t - (17 + i)); return e; };
    const tot = (t, a) => a && t <= 11 ? t + 10 : t;
    const hit = (t, a) => { const k = t * 2 + (a ? 1 : 0); if (memoH.has(k)) return memoH.get(k); let e = 0; for (let v = 1; v <= 10; v++) { const n = t + v, b = a || v === 1; e += m[v] * (n > 21 ? -1 : Math.max(stand(tot(n, b)), hit(n, b))); } memoH.set(k, e); return e; };
    const dbl = (t, a) => { let e = 0; for (let v = 1; v <= 10; v++) e += m[v] * stand(tot(t + v, a || v === 1)); return 2 * e; };
    let t = 0, a = false; for (const r of ranks) { t += val(r); if (r === 1) a = true; }
    const h = handInfo(ranks), out = { S: stand(h.total), H: hit(t, a), D: ranks.length === 2 ? dbl(t, a) : null, P: null };
    if (h.pair) {
      const p = h.pair; let e = 0;
      for (let v = 1; v <= 10; v++) { const n = p + v, b = p === 1 || v === 1; e += m[v] * (p === 1 ? stand(tot(n, true)) : Math.max(stand(tot(n, b)), hit(n, b), dbl(n, b))); }
      out.P = 2 * e;
    }
    let bust = 0; if (!h.soft) for (let v = 1; v <= 10; v++) if (h.total + v > 21) bust += m[v];
    return { ev: out, dealerBust: d[5], dealer: d, bust, tenShare: m[10], insurance: m[10] * 3 - 1 };
  }

  /* Shoe */
  function shuffle(a, rnd) { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function newShoe(decks, rnd) { const a = []; for (let d = 0; d < decks; d++) for (let s = 0; s < 4; s++) for (let r = 1; r <= 13; r++) a.push({ rank: r, suit: s }); return shuffle(a, rnd); }

  root.CT = { val, tag, isRed, PLANS, handInfo, basic, best, why, whyBasic, findIndex, INDEX, INSURE_AT, VERB, NAME, RAMP, units, trueCount, halfDecks, mix, dealerOdds, odds, shuffle, newShoe, signed, upName, aUp };
  if (typeof module !== 'undefined') module.exports = root.CT;
})(typeof window !== 'undefined' ? window : globalThis);
