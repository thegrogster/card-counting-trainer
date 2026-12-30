'use strict';
/* Question makers for the lessons and the practice page */
const TAG_WHY = t => t > 0 ? '2 to 6 are low cards. When they leave, the shoe gets better for you, so <b>+1</b>.' : t < 0 ? 'Tens, faces and aces are what you want left in the shoe. When one leaves, that\'s <b>−1</b>.' : '7, 8 and 9 barely matter, so they count <b>0</b>.';
const STRAT = { h17: false, canDouble: true, canSplit: true };
const ACTS = [['Hit', 'H'], ['Stand', 'S'], ['Double', 'D'], ['Split', 'P']];
const upCard = v => ({ rank: v === 10 ? pick([10, 11, 12, 13]) : v, suit: randInt(4) });
const vsView = (cards, up) => el('div.vs', null, el('div', null, el('div.group-label', null, 'You'), cardsRow(cards)), el('div', null, el('div.group-label', null, 'Dealer shows'), cardsRow([up])));
const handName = h => h.pair ? `a pair of ${h.pair === 1 ? 'aces' : h.pair + 's'}` : (h.soft ? 'a soft ' : [8, 11, 18].includes(h.total) ? 'an ' : 'a ') + h.total;
const sumText = cs => cs.map(c => sg(CT.tag(c.rank))).join(', ');

const Drill = {
  tag() { const c = randCard(), t = CT.tag(c.rank); return { ask: 'What does this card count as?', view: cardsRow([c]), choices: [['+1', 1], ['0', 0], ['−1', -1]], answer: t, show: sg, why: TAG_WHY(t), hint: 'Low cards (2 to 6) are +1. Middle cards (7, 8, 9) are 0. Tens, faces and aces are −1.', quick: true }; },
  run(n = 3, start = null) {
    return () => {
      const k = typeof n === 'function' ? n() : n, cs = Array.from({ length: k }, randCard), s = start === null ? randInt(13) - 5 : start, d = cs.reduce((a, c) => a + CT.tag(c.rank), 0);
      const ps = cs.filter(c => CT.tag(c.rank) > 0).length, ms = cs.filter(c => CT.tag(c.rank) < 0).length;
      return { ask: s ? `The count was ${sg(s)}. What is it now?` : 'Starting from 0, what\'s the count?', view: cardsRow(cs), num: { start: s }, answer: s + d, show: sg,
        why: `The cards are ${sumText(cs)}. ${ps && ms ? `${Math.min(ps, ms)} low and ${Math.min(ps, ms)} high cancel out. ` : ''}That adds up to <b>${sg(d)}</b>${s ? `, and ${sg(s)} becomes <b>${sg(s + d)}</b>` : ''}.`, hint: 'Look for a low card and a high card together. They cancel out, so you can skip both.' };
    };
  },
  decks(marks = true) {
    return () => { const D = pick([6, 6, 8]), left = 1 + randInt((D - 1.5) * 2) / 2, used = Math.round((D - left) * 52 + randInt(9) - 4); return { ask: 'How many decks are left to deal?', view: tray(used, D, marks), num: { start: D / 2, step: 0.5, min: 0.5, max: D }, answer: CT.halfDecks(D * 52 - used), show: deckWord, why: `About ${deckWord(D - left)} ${D - left === 1 ? 'is' : 'are'} in the tray. ${D} minus ${D - left} leaves <b>${left}</b>.`, hint: `Judge how many decks are in the tray, then take that away from ${D}.` }; };
  },
  tc(marks = true) {
    return () => {
      const D = pick([6, 6, 8]), left = 1 + randInt((D - 1.5) * 2) / 2, used = Math.round((D - left) * 52), rc = randInt(5) ? randInt(17) - 3 : -randInt(9), t = CT.trueCount(rc, left), exact = rc / left;
      return { ask: `The running count is ${sg(rc)}. What's the true count?`, view: tray(used, D, marks), num: { start: 0 }, answer: t, show: sg,
        why: `${deckWord(left)[0].toUpperCase() + deckWord(left).slice(1)} left. ${sg(rc)} ÷ ${left} = ${sg(Math.round(exact * 10) / 10)}${Number.isInteger(exact) ? '' : `, and you round <b>down</b>, to <b>${sg(t)}</b>`}.`, hint: `First work out the decks left (${D} minus what's in the tray). Then divide the running count by it and round down. Below zero, down means further from zero: −1.5 becomes −2.` };
    };
  },
  bet() { const tc = randInt(9) - 2, u = CT.units(tc); return { ask: `The true count is ${sg(tc)}. How many units do you bet?`, view: el('div.big', null, 'True count ' + sg(tc)), choices: [1, 2, 4, 6, 8].map(x => [String(x), x]), answer: u, why: `At ${sg(tc)} your edge is about ${pct(edgeAt(tc))}. ${u === 1 ? 'The house still has the edge, so bet the least you can.' : u === 8 ? 'This is as good as it gets, so bet your maximum.' : 'You have the edge, and it grows with the count, so the bet does too.'}`, hint: '+1 is 2 units, +2 is 4, +3 is 6, and +4 or more is 8. Zero or less is always 1.' }; },
  /* The optional counts, Red 7 and Big Five */
  tagP(P) {
    const big = P.id === 'big5', vals = big ? [3, 2, 1, 0, -2] : [1, 0, -1];
    return () => {
      const c = !big && randInt(5) < 2 ? { rank: 7, suit: randInt(4) } : big && !randInt(4) ? { rank: pick([2, 5, 7]), suit: randInt(4) } : randCard(), t = P.tag(c), v = CT.val(c.rank);
      const why = big ? (t === 3 ? 'The <b>5</b> is the best card to see gone, so it gets <b>+3</b>.' : t === 2 ? '3, 4 and 6 are strong low cards: <b>+2</b>.' : t === 1 ? '2 and 7 only help a little: <b>+1</b>.' : t === 0 ? '8 and 9 count <b>0</b>.' : 'Tens, faces and aces are what you want left: <b>−2</b>.') : v === 7 ? (t ? 'It\'s a <b>red</b> 7, so +1.' : 'It\'s a <b>black</b> 7, so 0.') : TAG_WHY(t).replace('7, 8 and 9', 'Black 7s, 8s and 9s');
      return { ask: `What does this card count as in ${P.name}?`, view: cardsRow([c]), choices: vals.map(x => [sg(x), x]), answer: t, show: sg, why, hint: big ? 'The 5 is +3. Its neighbours 3, 4 and 6 are +2. The ends, 2 and 7, are +1.' : 'It\'s Hi-Lo with one change: hearts and diamonds make a 7 worth +1.', quick: true };
    };
  },
  runP(P, n = 3) { return () => { const big = P.id === 'big5', cs = Array.from({ length: typeof n === 'function' ? n() : n }, randCard); if (!big && randInt(2)) cs[randInt(cs.length)] = { rank: 7, suit: randInt(4) }; const s = big ? randInt(31) - 26 : randInt(15) - 12, d = cs.reduce((a, c) => a + P.tag(c), 0); return { ask: `The ${P.count} was ${sg(s)}. What is it now?`, view: cardsRow(cs), num: { start: s }, answer: s + d, show: sg, why: `The cards are ${cs.map(c => sg(P.tag(c))).join(', ')}. That adds up to <b>${sg(d)}</b>, and ${sg(s)} becomes <b>${sg(s + d)}</b>.`, hint: big ? 'Cancel first: a 3, 4 or 6 wipes out a ten or an ace. A 2 and a 7 together do too.' : 'Cancel a low card against a high card first. Then check the colour of any 7.' }; }; },
  startP(P) { const k = -P.start(1); return () => { const D = pick([2, 6, 8]), a = P.start(D); return { ask: `Fresh shoe, ${D} decks. What number do you start on?`, view: el('div.big', null, `${D} decks`), num: { start: 0 }, answer: a, show: sg, why: `${k === 2 ? 'Two' : 'Four'} for each deck, below zero: ${D} × −${k} = <b>${sg(a)}</b>.`, hint: `Multiply the number of decks by ${k} and put a minus in front.` }; }; },
  leaveP(P) { return () => { const D = pick([6, 6, 8, 2]), at = P.leaveAt(D), n = at + pick([-4, -2, -1, 0, 1, 2, 3, 6]); return { ask: `${D} decks, and your ${P.count} is ${sg(n)}. Stay or leave?`, view: el('div.big', null, sg(n)), choices: [['Stay', 'S'], ['Leave', 'L']], answer: n <= at ? 'L' : 'S', show: a => a === 'L' ? 'leave' : 'stay', why: `You started at ${sg(P.start(D))}, so your leaving point is <b>${sg(at)}</b> or lower.`, hint: `Take ${P.start(D) - at} away from the number you started on.` }; }; },
  planP(P) {
    const st = P.RAMP.map(r => r[0]).reverse(), gap = st[1] - st[0], list = `${sg(st[0])} is 2 units, ${sg(st[1])} is 4, ${sg(st[2])} is 6 and ${sg(st[3])} is 8`;
    return () => {
      const k = randInt(5), rc = (pick([-5, -4, -3, -2, -1, -1, 0, 1, 2, 2, 3]) * gap) + randInt(gap);
      if (k < 2) { const u = P.units(rc); return { ask: `Your ${P.count} is ${sg(rc)}. How many units do you bet?`, view: el('div.big', null, sg(rc)), choices: [1, 2, 4, 6, 8].map(x => [String(x), x]), answer: u, why: u === 1 ? `Below ${sg(st[0])} the house still has the edge, or it's too close to call. Bet the minimum.` : `The steps are ${st.map(sg).join(', ')}, for 2, 4, 6 and 8 units. ${sg(rc)} has reached the ${u}-unit step.`, hint: `${list}. Below ${sg(st[0])} is always 1.` }; }
      if (k === 2) return { ask: `The dealer shows an ace and your ${P.count} is ${sg(rc)}. Take insurance?`, view: cardsRow([upCard(1)]), choices: [['Yes', 'Y'], ['No', 'N']], answer: rc >= P.INSURE_AT ? 'Y' : 'N', show: a => a === 'Y' ? 'yes' : 'no', why: `Take insurance at <b>${sg(P.INSURE_AT)}</b> or more, and never below that.`, hint: `It shares its number with the ${P.units(P.INSURE_AT)}-unit bet.` };
      const x = pick(P.INDEX), c = x[2] + pick([-gap, -1, 0, 0, 1, gap]), cs = x[0] === 9 ? [[4, 5], [3, 6], [2, 7]] : x[0] === 10 ? [[4, 6], [3, 7], [2, 8]] : x[0] === 11 ? [[5, 6], [4, 7], [3, 8]] : x[0] === 12 ? [[10, 2], [9, 3], [8, 4]] : x[0] === 15 ? [[10, 5], [9, 6]] : [[10, 6], [9, 7]];
      const cards = pick(cs).map(v => upCard(v)), h = CT.handInfo(cards.map(q => q.rank)), r = P.best(h, x[1], STRAT, c);
      return { ask: `${P.count[0].toUpperCase() + P.count.slice(1)} ${sg(c)}. You have ${handName(h)} against ${CT.aUp(x[1])}. What do you do?`, view: vsView(cards, upCard(x[1])), choices: ACTS.slice(0, 3), answer: r.act, show: a => CT.VERB[a], why: CT.why(h, x[1], r, c, P.count), hint: `The number to remember for this hand is ${sg(x[2])}.` };
    };
  },
  _hand() { let cs, h; do { cs = [randCard(), randCard()]; h = CT.handInfo(cs.map(c => c.rank)); } while (h.bj); return [cs, h]; },
  basic() {
    let cs, h, up; do { [cs, h] = Drill._hand(); up = 1 + randInt(10); } while (((h.total >= 17 && !h.soft && !h.pair) || (h.total < 8 && !h.pair)) && randInt(8));
    const b = CT.basic(h, up, STRAT);
    return { ask: `You have ${handName(h)} against ${CT.aUp(up)}. What do you do?`, view: vsView(cs, upCard(up)), choices: h.pair ? ACTS : ACTS.slice(0, 3), answer: b, show: a => CT.VERB[a], why: CT.whyBasic(h, up, b), hint: up >= 2 && up <= 6 ? 'The dealer is weak here and may bust. Avoid busting first, and look for chances to double or split.' : 'The dealer is strong here. Assume there\'s a ten underneath.' };
  },
  index() {
    if (!randInt(6)) { const tc = randInt(6); return { ask: `The dealer shows an ace and the true count is ${sg(tc)}. Take insurance?`, view: cardsRow([upCard(1)]), choices: [['Yes', 'Y'], ['No', 'N']], answer: tc >= 3 ? 'Y' : 'N', show: a => a === 'Y' ? 'yes' : 'no', why: 'Insurance pays 2 to 1, so it only makes money when more than a third of the cards left are tens. That starts at a true count of <b>+3</b>. What you\'re holding doesn\'t matter.', hint: 'It depends only on the count, never on your hand.' }; }
    const x = pick(CT.INDEX.s17.slice(0, 15)), tc = x[2] + pick([-2, -1, 0, 0, 1, 2]), [t, up] = x;
    const cs = t === 9 ? [[4, 5], [3, 6], [2, 7]] : t === 10 ? [[4, 6], [3, 7], [2, 8]] : t === 11 ? [[5, 6], [4, 7], [3, 8], [2, 9]] : t === 12 ? [[10, 2], [9, 3], [8, 4], [7, 5]] : t === 13 ? [[10, 3], [9, 4], [8, 5], [7, 6]] : t === 15 ? [[10, 5], [9, 6]] : [[10, 6], [9, 7]];
    const cards = pick(cs).map(v => upCard(v)), h = CT.handInfo(cards.map(c => c.rank)), r = CT.best(h, up, STRAT, tc);
    return { ask: `True count ${sg(tc)}. You have ${handName(h)} against ${CT.aUp(up)}. What do you do?`, view: vsView(cards, upCard(up)), choices: ACTS.slice(0, 3), answer: r.act, show: a => CT.VERB[a], why: CT.why(h, up, r, tc), hint: `The number to remember for this hand is ${sg(x[2])}.` };
  },
};

/* Flip through a deck against the clock, with one to three cards left out at the end */
function countdown(onDone) {
  const box = el('div.quiz'); let deck, hide, i, per = 1, auto = 0, timer = null, t0 = 0;
  const start = () => {
    clearInterval(timer); deck = CT.newShoe(1, randInt); hide = 1 + randInt(3); i = 0; box.innerHTML = '';
    const stage = el('div.cards.mid', { style: 'min-height:120px' }, cardEl(null, { down: true })), left = el('span', null, `${52 - hide} cards to go`), clock = el('span', null, '0.0 s'), row = el('div.row', { style: 'justify-content:center;margin-top:12px' });
    const show = () => {
      if (!box.isConnected && t0) { clearInterval(timer); return; }
      if (!t0) { t0 = performance.now(); timer = setInterval(() => { if (!box.isConnected) return clearInterval(timer); clock.textContent = ((performance.now() - t0) / 1000).toFixed(1) + ' s'; }, 100); if (auto) { const go = () => { if (box.isConnected && i < 52 - hide) { show(); setTimeout(go, auto); } }; setTimeout(go, auto); } }
      if (i >= 52 - hide) return ask();
      const n = Math.min(per, 52 - hide - i); stage.innerHTML = ''; for (let k = 0; k < n; k++) stage.append(cardEl(deck[i++]));
      left.textContent = `${52 - hide - i} cards to go`; btn.textContent = i >= 52 - hide ? 'Done, enter my count' : 'Next';
      if (auto && i >= 52 - hide) btn.disabled = false;
    };
    const btn = el('button.primary', { onclick: () => { if (auto && t0 && i < 52 - hide) return; show(); } }, 'Start');
    const ask = () => {
      clearInterval(timer); const secs = (performance.now() - t0) / 1000, rest = deck.slice(52 - hide), ans = -rest.reduce((a, c) => a + CT.tag(c.rank), 0), st = stepper(0);
      row.innerHTML = ''; stage.innerHTML = ''; for (let k = 0; k < hide; k++) stage.append(cardEl(null, { down: true }));
      const fb = el('div.fb'), chk = el('button.primary', { onclick: () => {
        chk.disabled = true; st.lock(); const ok = st.value === ans; stage.innerHTML = ''; rest.forEach(c => stage.append(cardEl(c, { tag: true })));
        const d = Store.d.drill.deck = Store.d.drill.deck || { n: 0, ok: 0, run: 0, best: 0 }; Store.tally('deck', ok); if (ok && !auto) { d.time = Math.min(d.time || 999, secs); Store.save(); }
        fb.append(el('b' + (ok ? '.good' : '.bad'), null, ok ? `Right, in ${secs.toFixed(1)} seconds. ` : `Not quite. It should be ${sg(ans)}. `), `A full deck always adds up to 0, so your count had to be the opposite of the ${hide} card${hide > 1 ? 's' : ''} left over (${sumText(rest)}). ${ok ? secs > 60 ? 'Accuracy first. The speed comes by itself.' : secs > 30 ? 'Good pace. Many counters aim for about 30 seconds.' : 'That\'s casino speed.' : 'Slow down and count in pairs. Being right matters more than being fast.'}`, el('button.primary', { onclick: () => { t0 = 0; start(); }, style: 'display:block;margin-top:12px' }, 'Go again'));
        if (ok && onDone) onDone();
      } }, 'Check');
      row.append(el('span', null, `${hide} card${hide > 1 ? 's are' : ' is'} left over. What's your count?`), st.box, chk); box.append(fb);
    };
    row.append(btn, labelled('', selectEl([[1, '1 card at a time'], [2, '2 at a time'], [3, '3 at a time']], per, v => { per = +v; })), labelled('', selectEl([[0, 'I flip the cards'], [2000, 'Slow auto'], [1200, 'Medium auto'], [700, 'Fast auto']], auto, v => { auto = +v; })));
    box.append(el('div.score', null, left, clock), stage, row);
  };
  start(); return box;
}

const DRILLS = [
  ['tag', 'Card values', 'One card at a time: +1, 0 or −1? The very first skill.', () => quiz({ gen: Drill.tag, name: 'tag' })],
  ['run', 'Running count', 'Add up two to six cards from wherever the count was.', () => quiz({ gen: Drill.run(() => 2 + randInt(5)), name: 'run' })],
  ['deck', 'Deck countdown', 'Count a whole deck against the clock. The classic test.', () => countdown()],
  ['tc', 'True count', 'Read the discard tray, then divide. No deck marks here, like a real table.', () => quiz({ gen: Drill.tc(false), name: 'tc' })],
  ['bet', 'Bet sizing', 'Pick the right bet for the count.', () => quiz({ gen: Drill.bet, name: 'bet' })],
  ['basic', 'Basic strategy', 'The right play for each hand, and the reason.', () => quiz({ gen: Drill.basic, name: 'basic' })],
  ['index', 'Count-based plays', 'When the count changes the right play.', () => quiz({ gen: Drill.index, name: 'index' })],
  ['run7', 'Red 7: the count', 'Optional. Watch the colour of the sevens. No dividing.', () => quiz({ gen: Drill.runP(CT.PLANS.red7, () => 2 + randInt(4)), name: 'run7' })],
  ['plan7', 'Red 7: bets and plays', 'Optional. One short list of numbers for everything.', () => quiz({ gen: Drill.planP(CT.PLANS.red7), name: 'plan7' })],
  ['run5', 'Big Five: the count', 'Optional. Whole numbers from −2 to +3, and no dividing.', () => quiz({ gen: Drill.runP(CT.PLANS.big5, () => 2 + randInt(4)), name: 'run5' })],
  ['plan5', 'Big Five: bets and plays', 'Optional. Everything changes at multiples of 4.', () => quiz({ gen: Drill.planP(CT.PLANS.big5), name: 'plan5' })],
];
function practicePage(sub) {
  const d = DRILLS.find(x => x[0] === sub);
  if (d) return el('section.panel', null, el('h3', null, d[1]), el('p', null, d[2]), d[3](), el('div.foot', null, el('button', { onclick: () => { location.hash = '#practice'; } }, 'All drills')));
  return el('section.panel', null, el('h2', null, 'Practice drills'), el('p', null, 'Short exercises for one skill at a time. Five minutes a day beats an hour once a week.'),
    el('div.tiles', null, DRILLS.map(([id, t, s]) => { const x = Store.d.drill[id]; return el('button.tile', { onclick: () => { location.hash = '#practice/' + id; } }, el('div.num', null, x && x.n ? `${Math.round(100 * x.ok / x.n)}% right · best run ${x.best}${x.time ? ` · ${x.time.toFixed(0)} s` : ''}` : 'Not tried yet'), el('b', null, t), el('span', null, s)); })));
}
