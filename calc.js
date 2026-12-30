'use strict';
/* Calculators */
const phi = z => { const t = 1 / (1 + 0.2316419 * Math.abs(z)), d = 0.3989423 * Math.exp(-z * z / 2), p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - p : p; };
const SPREADS = { 1: ['Same bet every hand', () => 1], 4: ['1 to 4 units', t => t >= 3 ? 4 : t >= 2 ? 3 : t >= 1 ? 2 : 1], 8: ['1 to 8 units (what this trainer teaches)', CT.units], 12: ['1 to 12 units (gets noticed)', t => t >= 4 ? 12 : t >= 3 ? 8 : t >= 2 ? 4 : t >= 1 ? 2 : 1] };
const RULE0 = { decks: 6, pen: '0.75', h17: 0, das: 1, ls: 0, rsa: 0, six5: 0 };
const PENS = [['0.5', 'Half the shoe'], ['0.65', 'About two thirds'], ['0.75', 'Three quarters'], ['0.85', 'Nearly all (85%)']];
const houseEdge = r => DATA.rules[[r.decks, +r.h17, +r.das, +r.ls, +r.rsa].join('|')][r.six5 ? 1 : 0];

// Long-run result of a betting plan. Money is in units; "per" is per hand.
function planResult(r, spread, index) {
  const shift = (DATA.rules[[r.decks, +r.h17, 1, 0, 0].join('|')][0] - DATA.rules[[r.decks, +r.h17, +r.das, +r.ls, +r.rsa].join('|')][0]) / 100;
  let w = 0, q = 0, b = 0, f = 0; DATA.bins[[r.decks, r.pen, r.h17 ? 'h17' : 's17', index ? 1 : 0].join('|')].forEach(([n, ev, v, bj], i) => { const u = SPREADS[spread][1](i - 10), e = ev + shift - (r.six5 ? 0.3 * bj : 0); f += n; w += n * u * e; q += n * u * u * v; b += n * u; });
  w /= f; q /= f; b /= f; return { per: w, sd: Math.sqrt(q - w * w), avg: b, edge: 100 * w / b };
}
const riskOfRuin = (p, bank) => p.per <= 0 ? 1 : Math.exp(-2 * p.per * bank / (p.sd * p.sd));

function ruleFields(r, change) {
  return el('div.fields', null,
    labelled('Decks', selectEl([[2, '2 decks'], [6, '6 decks'], [8, '8 decks']], r.decks, v => { r.decks = +v; change(); })),
    labelled('A blackjack pays', selectEl([[0, '3 to 2 ($15 on a $10 bet)'], [1, '6 to 5 ($12 on a $10 bet)']], r.six5, v => { r.six5 = +v; change(); })),
    labelled('Dealer with a soft 17 (ace and 6)', selectEl([[0, 'Stands (better for you)'], [1, 'Hits']], r.h17, v => { r.h17 = +v; change(); })),
    labelled('How much is dealt before a shuffle', selectEl(PENS, r.pen, v => { r.pen = v; change(); })),
    checkEl('You can double after splitting', !!r.das, v => { r.das = +v; change(); }),
    checkEl('Late surrender is offered', !!r.ls, v => { r.ls = +v; change(); }),
    checkEl('Aces can be split again', !!r.rsa, v => { r.rsa = +v; change(); }));
}

const Calc = {
  tc() {
    const rc = stepper(6), dk = stepper(3, 0.5, 0.5, 8), out = el('div'), box = el('div');
    const show = () => { const t = CT.trueCount(rc.value, dk.value), x = rc.value / dk.value, u = CT.units(t); out.innerHTML = ''; out.append(el('div.stats', null, statEl('True count', sg(t)), statEl('Your edge', pct(edgeAt(t)), edgeAt(t) < 0 ? 'bad' : 'good'), statEl('Suggested bet', u + (u > 1 ? ' units' : ' unit'))),
      el('p', null, `${sg(rc.value)} ÷ ${dk.value} = ${sg(Math.round(x * 100) / 100)}${Number.isInteger(x) ? '' : `, rounded down to ${sg(t)}`}. ${t >= 1 ? 'The shoe is on your side, so raise your bet.' : t === 0 ? 'The house still has a small edge, so bet your minimum.' : 'The low cards are still to come. Bet your minimum, or take a break until the shuffle.'}`)); };
    box.append(el('div.fields', null, el('label', null, 'Running count', rc.box), el('label', null, 'Decks left to deal', dk.box)), out); box.addEventListener('click', show); show(); return box;
  },
  hand() {
    let mine = [10, 6], up = 10, tc = 0, h17 = false; const out = el('div'), a = el('div.ranks'), b = el('div.ranks'), mineEl = el('div.cards', { style: 'min-height:72px;margin:8px 0' }), tcOut = el('b.gold');
    const rn = v => v === 1 ? 'A' : v === 10 ? '10/face' : String(v), slider = el('input', { type: 'range', min: -8, max: 10, value: 0, ariaLabel: 'True count' });
    const show = () => {
      mineEl.innerHTML = ''; mine.forEach((v, i) => mineEl.append(cardEl({ rank: v, suit: i % 4 }, { size: 'sm' }))); b.querySelectorAll('button').forEach(x => x.classList.toggle('on', +x.dataset.v === up)); tcOut.textContent = sg(tc); out.innerHTML = '';
      const h = CT.handInfo(mine); a.querySelectorAll('button').forEach(x => { x.disabled = mine.length >= 7 || (h.total >= 21 && !h.soft); });
      if (mine.length < 2) { out.append(el('p.note', null, 'Add at least two cards.')); return; }
      if (h.total > 21) { out.append(el('p.bad', null, `That's ${h.total}, a bust.`)); return; }
      if (h.bj) { out.append(el('p.good', null, 'Blackjack! Nothing to decide.')); return; }
      const o = { h17, canDouble: mine.length === 2, canSplit: mine.length === 2 }, r = CT.odds(mine, up, tc, o), rec = CT.best(h, up, o, tc), order = Object.entries(r.ev).filter(x => x[1] !== null).sort((x, y) => y[1] - x[1]);
      const gap = Math.abs(order[0][1] - order[1][1]), top = order[0][0];
      out.append(el('div.bars', { style: 'margin:14px 0' }, order.map(([k, v]) => { const w = Math.min(50, Math.abs(v) * 33); return el('div.b', { style: 'grid-template-columns:62px 1fr 66px' }, el('span', null, CT.NAME[k]), el('div.lane', null, el('i', { style: `width:${w}%;${v < 0 ? 'right:50%;background:#b3262d' : 'left:50%;background:#2f9a59'}` })), el('b' + (v < 0 ? '.bad' : '.good'), null, cents(v))); })),
        el('p.note', null, 'Average result for each $1 you bet, if you play the hand to the end.'),
        el('p', null, el('b.gold', null, `Play it: ${CT.NAME[rec.act]}. `), CT.why(h, up, rec, tc), gap < 0.012 ? ' It\'s nearly a coin flip between the top two, so don\'t worry about getting this one wrong.' : top !== rec.act && rec.act !== 'P' ? ` The numbers above lean towards ${CT.VERB[top]}. ${top === 'P' && h.pair === 10 ? 'Splitting tens can be right at high counts, but it\'s the quickest way to be spotted as a counter, so this trainer leaves it out.' : 'They\'re close estimates, so follow the rule.'}` : ''),
        el('div.stats', null, statEl('Dealer busts', pct(r.dealerBust * 100, 0)), statEl('You bust if you hit', pct(r.bust * 100, 0)), statEl('Tens and faces left', pct(r.tenShare * 100, 0)), up === 1 ? statEl('Insurance, per $1', cents(r.insurance), r.insurance < 0 ? 'bad' : 'good') : null));
    };
    for (let v = 1; v <= 10; v++) { a.append(el('button', { onclick: () => { mine.push(v); show(); } }, rn(v))); const x = el('button', { onclick: () => { up = v; show(); } }, rn(v)); x.dataset.v = v; b.append(x); }
    a.append(el('button', { onclick: () => { mine = []; show(); } }, 'Clear')); slider.oninput = () => { tc = +slider.value; show(); };
    const box = el('div', null, el('div.group-label', null, 'Your cards (tap to add)'), a, mineEl, el('div.group-label', null, 'Dealer shows'), b, el('div.group-label', { style: 'margin-top:14px' }, 'True count: ', tcOut), slider, checkEl('Dealer hits soft 17', false, v => { h17 = v; show(); }), out); show(); return box;
  },
  rules() {
    const r = { ...RULE0 }, out = el('div'); const show = () => {
      const e = houseEdge(r), p = planResult(r, 8, true), good = p.edge > 0.4, ok = p.edge > 0.1; out.innerHTML = '';
      out.append(el('div.stats', null, statEl('House edge, not counting', pct(e, 2), 'bad'), statEl('Your edge, counting with 1 to 8 units', pct(p.edge, 2), p.edge > 0 ? 'good' : 'bad')),
        el('p', null, el('span.verdict.' + (r.six5 || !ok ? 'v-bad' : good ? 'v-ok' : 'v-mid'), null, r.six5 ? 'Walk away' : good ? 'Good table for a counter' : ok ? 'Beatable, but thin' : 'Not worth counting'), ' ', r.six5 ? 'A 6 to 5 payout costs you more than the other rules put together. ' + (p.edge > 0 ? 'Even counted perfectly, there\'s far better.' : 'Counting can\'t make up for it.') : r.pen === '0.5' ? 'The shuffle comes too early. Good counts need time to build up.' : good ? 'Decent rules and enough cards dealt.' : 'Look for deeper dealing or a dealer who stands on soft 17.'),
        el('p.note', null, 'If the table uses a continuous shuffling machine (used cards go straight back in), the count never builds up and counting does nothing, whatever the rules.'));
    }; show(); return el('div', null, ruleFields(r, show), out);
  },
  bank() {
    const r = { ...RULE0 }, s = { spread: 8, index: true, min: 10, bank: 4000, hands: 70, hours: 40 }, out = el('div');
    const num = (k, lo, hi, step) => { const i = el('input', { type: 'number', min: lo, max: hi, step, value: s[k], inputMode: 'numeric' }); i.oninput = () => { const v = +i.value; if (v >= lo && v <= hi) { s[k] = v; show(); } }; return i; };
    const show = () => {
      const p = planResult(r, s.spread, s.index), N = s.hands * s.hours, hr = p.per * s.hands * s.min, win = p.per * N * s.min, sd = p.sd * Math.sqrt(N) * s.min, ror = riskOfRuin(p, s.bank / s.min), ahead = phi(win / sd); out.innerHTML = '';
      out.append(el('div.stats', null, statEl('Your edge', pct(p.edge, 2), p.per < 0 ? 'bad' : 'good'), statEl('Average per hour', (hr > 0 ? '+' : '') + (hr < 0 ? '−$' : '$') + Math.abs(hr).toFixed(2), hr < 0 ? 'bad' : 'good'), statEl(`After ${s.hours} hours, on average`, (win > 0 ? '+' : '') + cash(win), win < 0 ? 'bad' : 'good'), statEl('Chance you\'re ahead by then', pct(ahead * 100, 0)), statEl('Chance of ever going broke', pct(ror * 100, ror < 0.1 ? 1 : 0), ror > 0.1 ? 'bad' : 'good')),
        el('p', null, p.per > 0 ? `Expect big swings: after ${s.hours} hours, about two times out of three you'd be somewhere between ${cash(win - sd)} and ${cash(win + sd)}. ` : 'This plan loses in the long run, so the money runs out sooner or later. ', p.per > 0 ? `To keep the chance of going broke near 5%, you'd want about ${cash(Math.ceil(Math.log(20) * p.sd * p.sd / (2 * p.per)) * s.min)} set aside.` : ''),
        el('p.note', null, 'Assumes perfect counting and play. Mistakes, tips and slower games all lower it. "Going broke" means losing the whole bankroll at some point if you play on forever without changing your bets.'));
    };
    const body = el('div', null, el('div.fields', null, labelled('Smallest bet, 1 unit ($)', num('min', 1, 1000, 1)), labelled('Money set aside for this ($)', num('bank', 100, 1000000, 100)), labelled('Hands per hour', num('hands', 20, 300, 5)), labelled('Hours played', num('hours', 1, 5000, 1)), labelled('How far you raise your bets', selectEl(Object.entries(SPREADS).map(([k, v]) => [k, v[0]]), s.spread, v => { s.spread = +v; show(); })), checkEl('I know the count-based plays', true, v => { s.index = v; show(); })), el('h4', null, 'Table rules'), ruleFields(r, () => show()), out); show(); return body;
  },
};
const CALCS = [['tc', 'True count and bet', 'Turn a running count into a true count, your edge and a bet.'], ['hand', 'Hand odds', 'What each play is worth for any hand, at any count, and why.'], ['rules', 'Rate a table', 'Is this table worth sitting at?'], ['bank', 'Bankroll and risk', 'What you\'d really make per hour, and the chance of going broke.']];
function calcPage(sub) {
  const c = CALCS.find(x => x[0] === sub) || CALCS[0];
  return el('section.panel', null, el('h2', null, 'Calculators'), el('div.controls', { style: 'margin-bottom:16px' }, CALCS.map(x => el('button' + (x === c ? '.primary' : ''), { onclick: () => { location.hash = '#calc/' + x[0]; } }, x[1]))), el('h3', null, c[1]), el('p', null, c[2]), Calc[c[0]](),
    el('p.note', { style: 'margin-top:14px' }, 'For learning at home. Don\'t use this, or any device, while you play in a casino.'));
}
