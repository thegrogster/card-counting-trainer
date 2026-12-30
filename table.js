'use strict';
/* Practice table with a coach */
const COACH = { full: ['Hold my hand', 'The count, the bet and the best play are shown and explained every time.'], ask: ['Quiz me', 'You keep the count. The coach checks it before each bet and corrects your plays.'], solo: ['On my own', 'No help while you play. You get a report at the end of each shoe.'] };
const STRATS = {
  hilo: () => 'The standard count, from lessons 1 to 10. You divide by the decks left.',
  red7: () => 'Red sevens count too. You start below zero and never divide. Earns about the same as Hi-Lo.',
  big5: () => `Our own plan. No dividing, and you leave bad shoes. Earns the most, with <b>bigger swings</b>: the maximum bet is out about 1 hand in ${Math.round(100 / DATA.plans.big5_leave6.top)}, against 1 in ${Math.round(100 / DATA.plans.hilo6.top)} for Hi-Lo.`,
};
const STRAT_LESSON = { red7: 'l11', big5: 'l12' };
let tableRun = 0;

function tablePage() {
  const me = ++tableRun, alive = () => me === tableRun && root.isConnected !== false;
  const S = Object.assign({ coach: 'full', decks: 6, h17: false, others: 1, index: true, speed: 1, bank: 2000, plan: 'hilo', leave: null }, Store.d.set.table);
  if (!Object.keys(STRATS).includes(S.plan)) S.plan = 'hilo'; if (!S.leave || typeof S.leave !== 'object') S.leave = {}; const PL = CT.PLANS[S.plan], leaving = typeof S.leave[S.plan] === 'boolean' ? S.leave[S.plan] : S.plan === 'big5';
  if (!COACH[S.coach]) S.coach = 'full'; if (![6, 8].includes(S.decks)) S.decks = 6; if (![0, 1, 2].includes(S.others)) S.others = 1; if (![1, 0.5, 0.2].includes(S.speed)) S.speed = 1; if (!Number.isFinite(S.bank)) S.bank = 2000; S.h17 = !!S.h17; S.index = !!S.index;
  const UNIT = 10, keep = () => { Store.d.set.table = S; Store.save(); };
  let shoe, cut, rc, used, seen, rep, dealer, hands, others, active = -1, wake = null, peek = false, buttons = {}, holeDown = true, dealing = false, rounds = 0, asked = 0;

  const top = el('div.topline'), dealerBox = el('div.seat'), othersBox = el('div.others'), mineBox = el('div.seat'), acts = el('div.acts.controls', { style: 'min-height:48px' }), say = el('div.say', { role: 'status' }), counts = el('div.countrow'), setBox = el('div');
  const root = el('div', null, el('div.play', null, el('section.panel', null, top, el('div.upper', null, dealerBox, othersBox), mineBox, acts), el('section.panel.coach', null, el('h2', null, 'Coach'), counts, say)), el('details.panel', null, el('summary', { style: 'cursor:pointer;font-weight:600' }, 'Table settings'), setBox));
  root.querySelector('details').style.marginTop = '18px';

  // nNow: the number this strategy bets and plays by. eqNow: the matching Hi-Lo true count, for odds and edges.
  const left = () => shoe.length - used, nNow = () => PL.now(rc, CT.halfDecks(left())), eqNow = () => PL.eq(rc, CT.halfDecks(left())), theCount = PL.div ? 'true count' : PL.count, START = PL.start(S.decks), LEAVE = PL.leaveAt(S.decks), tagger = c => PL.tag(c);
  const wait = ms => sleep(ms * S.speed);
  const choose = () => new Promise(r => { wake = r; });
  const talk = (...x) => { say.innerHTML = ''; x.forEach(t => t && say.append(typeof t === 'string' ? el('p', { html: t }) : t)); };
  const newShoe = () => { shoe = CT.newShoe(S.decks, randInt); used = 0; rc = START; cut = Math.floor(shoe.length * 0.75); rep = { rounds: 0, cq: 0, cok: 0, bq: 0, bok: 0, pq: 0, pok: 0, won: 0, exp: 0, peeks: 0, lq: 0, lok: 0, misses: [] }; dealer = []; hands = []; others = []; };
  const see = c => { rc += PL.tag(c); seen.push(c); };
  const take = (up = true) => { const c = shoe[used++]; c.fresh = true; if (up) see(c); return c; };

  function draw() {
    if (!alive()) return;
    const show = S.coach === 'full' || peek, card = c => { const e = cardEl(c, { tag: S.coach === 'full' && tagger, deal: c.fresh }); c.fresh = false; return e; };
    top.innerHTML = ''; top.append(el('span', null, 'Bankroll ', el('b', null, cash(S.bank))), el('span', null, `Hand ${rep.rounds + (dealing ? 1 : 0)} of this shoe · 1 unit = $${UNIT}`), el('span', null, `Cards dealt: ${Math.round(100 * used / shoe.length)}%`));
    dealerBox.innerHTML = ''; const dv = dealer.length ? CT.handInfo((holeDown ? dealer.slice(0, 1) : dealer).map(c => c.rank)) : null;
    dealerBox.append(el('div.group-label', null, 'Dealer' + (dv ? ' · ' + (dv.total > 21 ? 'bust' : dv.bj ? 'blackjack' : dv.total) : '')), el('div.hand', null, dealer.map((c, i) => i === 1 && holeDown ? cardEl(c, { down: true }) : card(c))));
    othersBox.innerHTML = ''; others.forEach((o, i) => { const h = CT.handInfo(o.map(c => c.rank)); othersBox.append(el('div.seat', null, el('div.group-label', null, `Player ${i + 1}${o.length ? ' · ' + (h.total > 21 ? 'bust' : h.total) : ''}`), el('div.hand.small', null, o.map(c => { const e = cardEl(c, { size: 'sm', tag: S.coach === 'full' && tagger, deal: c.fresh }); c.fresh = false; return e; })))); }); othersBox.hidden = !others.length;
    mineBox.innerHTML = ''; mineBox.append(el('div.group-label', null, 'You'), el('div.hands', null, hands.length ? hands.map((h, i) => { const v = CT.handInfo(h.cards.map(c => c.rank)); return el('div.phand' + (i === active ? '.active' : ''), null, el('div.hand', null, h.cards.map(card)), el('div.meta', null, el('b', null, h.cards.length ? (v.total > 21 ? 'Bust' : (v.soft && v.total < 21 ? 'Soft ' : '') + v.total) : ''), ` · $${h.bet}`, h.res ? el('span.' + (h.win > 0 ? 'good' : h.win < 0 ? 'bad' : 'gold'), null, ' · ' + h.res) : '')); }) : el('div.hand')));
    counts.innerHTML = '';
    if (show && !PL.div) counts.append(el('div', null, el('div.big', null, sg(rc)), el('small', null, PL.count)), el('div', null, el('div.big', null, sg(START)), el('small', null, 'Started at')), leaving ? el('div', null, el('div.big' + (rc <= LEAVE ? '.bad' : ''), null, sg(LEAVE)), el('small', null, 'Leave at')) : '');
    else if (show) counts.append(el('div', null, el('div.big', null, sg(rc)), el('small', null, 'Running')), el('div.op', null, '÷'), el('div', null, el('div.big', null, String(CT.halfDecks(left()))), el('small', null, 'Decks left')), el('div.op', null, '='), el('div', null, el('div.big', null, sg(nNow())), el('small', null, 'True count')));
    else counts.append(tray(used, S.decks, S.coach === 'ask'));
    if (S.coach !== 'full') counts.append(el('button', { onclick: () => { if (!peek) rep.peeks++; peek = !peek; draw(); } }, peek ? 'Hide the count' : 'Show me the count'));
  }
  const offer = list => { acts.innerHTML = ''; buttons = {}; list.forEach(([label, v, cls]) => { const b = el('button' + (cls ? '.' + cls : ''), { onclick: () => { if (!wake) return; const w = wake; wake = null; acts.querySelectorAll('button').forEach(x => { x.disabled = true; }); w(v); } }, label); buttons[v] = b; acts.append(b); }); };
  const oddsLine = (ranks, up, o, tc, keys) => { const e = CT.odds(ranks, up, tc, o).ev, l = keys.filter(k => e[k] !== null).map(k => [k, e[k]]).sort((a, b) => b[1] - a[1]); return el('p.note', null, 'Average result per $1 bet: ' + l.map(([k, v]) => `${CT.VERB[k]} ${cents(v)}`).join(', ') + '.' + (l.length > 1 && Math.abs(l[0][1] - l[1][1]) < 0.012 ? ' The top two are nearly equal.' : '')); };
  // The simple list and the exact odds can differ by a hair, because an undivided count ignores the decks left.
  const listNote = (ranks, up, o, act) => { const h = CT.handInfo(ranks); if (PL.div || h.soft || (h.pair && h.pair !== 5) || !S.index) return null; const e = CT.odds(ranks, up, eqNow(), o).ev, b = Object.entries(e).filter(x => x[1] !== null && x[0] !== 'P' && (x[0] !== 'D' || o.canDouble)).sort((x, y) => y[1] - x[1])[0]; return b[0] !== act && b[1] - e[act] > 0.003 ? el('p.note', null, `With this many decks left, ${CT.VERB[b[0]]} is really ${b[1] - e[act] > 0.02 ? 'better' : 'a touch better'}, by about ${((b[1] - e[act]) * 100).toFixed(1)}¢ per $1. It's the price of one short list and no dividing.`) : null; };
  const edgeNow = () => edgeAt(eqNow(), `6|0.75|${S.h17 ? 'h17' : 's17'}|${S.index ? 1 : 0}`);
  const listWhy = n => { const u = PL.units(n), e = edgeNow(), low = PL.RAMP[3][0]; return `Your ${PL.count} is <b>${sg(rc)}</b>. ` + (u > 1 ? `That's reached the ${sg(PL.RAMP.find(r => n >= r[0])[0])} step${e > 0 ? `, and your edge is about <b class="good">${pct(e)}</b>` : ''}. Bet <b>${u} units ($${u * UNIT})</b>.` : `Your bets don't go up until ${sg(low)}. ${e > 0 ? 'It\'s close to even now' : `The house is ahead by about ${pct(-e)}`}, so bet the minimum, <b>1 unit ($${UNIT})</b>.`); };
  const leaveWhy = n => `<b class="bad">Time to leave.</b> Your ${theCount} is <b>${sg(n)}</b>, and the plan is to go at ${sg(LEAVE)} or lower. Too many high cards have gone, and a shoe like this rarely recovers. Every hand here costs you about ${pct(Math.max(0, -edgeNow()))} of your bet.`;
  const betWhy = (tc, d) => { if (!PL.div) return listWhy(tc); const e = edgeAt(tc, `6|0.75|${S.h17 ? 'h17' : 's17'}|${S.index ? 1 : 0}`), u = CT.units(tc); return `The running count is <b>${sg(rc)}</b> with about <b>${deckWord(d)}</b> left, so the true count is <b>${sg(tc)}</b>. ` + (tc >= 1 ? `More high cards than normal are left, which gives you an edge of about <b class="good">${pct(e)}</b>. Bet <b>${u} units ($${u * UNIT})</b>.` : tc === 0 ? `That's neutral, and the house keeps its small edge (${pct(-e)}). Bet the minimum, <b>1 unit ($${UNIT})</b>.` : `Extra low cards are still to come, which helps the dealer (${pct(-e)} house edge). Bet the minimum, <b>1 unit ($${UNIT})</b>.`); };

  async function betPhase(recap) {
    const d = CT.halfDecks(left()), tc = nNow(), u = PL.units(tc), before = rc, bad = leaving && used > 0 && tc <= LEAVE; peek = false; dealing = false; draw();
    if (S.coach === 'ask') {
      acts.innerHTML = ''; const a = stepper(PL.div ? 0 : asked), b = stepper(0);
      const got = choose(); talk(...recap, used ? 'Before you bet: what\'s the count?' : `New shoe. The count starts at ${sg(START)}. Tap Check to begin.`);
      asked = before; acts.append(el('span', null, PL.div ? 'Running' : 'Count'), a.box, ...(PL.div ? [el('span', null, 'True'), b.box] : []), el('button.primary', { onclick: () => { if (wake) { const w = wake; wake = null; w(true); } } }, 'Check'));
      await got; if (!alive()) return null;
      if (used) { rep.cq++; const ok = a.value === rc, tk = !PL.div || b.value === tc; if (ok) rep.cok++; Store.tally('tableCount', ok);
        if (!PL.div) talk(ok ? `<b class="good">Right.</b> It's ${sg(rc)}. ${leaving ? 'Now pick your bet, or leave the shoe.' : 'Now pick your bet.'}` : `<b class="bad">The count is ${sg(rc)}</b>, not ${sg(a.value)}. Carry on from ${sg(rc)} and pick your bet.`);
        else talk(ok && tk ? `<b class="good">Both right.</b> Running ${sg(rc)}, true ${sg(tc)}. Now pick your bet.` : `${ok ? '<b class="good">Running count right.</b>' : `<b class="bad">The running count is ${sg(rc)}</b>, not ${sg(a.value)}.`} ${tk ? 'True count right.' : `${sg(rc)} ÷ ${d} decks left, rounded down, is <b>${sg(tc)}</b>.`} Carry on from ${sg(rc)} and pick your bet.`); } else talk(`Pick your bet. At ${sg(START)}, that's the minimum.`);
    } else if (S.coach === 'full') talk(...recap, bad ? leaveWhy(tc) : betWhy(tc, d)); else talk(...recap, 'Place your bet.');
    offer([...[1, 2, 4, 6, 8].map(x => [`${x} · $${x * UNIT}`, x, S.coach === 'full' && !bad && x === u ? 'primary' : '']), ...(used ? [['Leave this shoe', 'leave', S.coach === 'full' && bad ? 'primary' : '']] : [])]);
    if (S.bank < UNIT * 8) acts.append(el('button', { onclick: () => { S.bank += 2000; keep(); draw(); } }, 'Add $2,000'));
    const bet = await choose(); if (!alive()) return null;
    if (bad) { rep.lq++; if (bet === 'leave') rep.lok++; else rep.misses.push(`Stayed in the shoe at ${sg(tc)}. The plan is to leave at ${sg(LEAVE)} or lower.`); }
    if (bet === 'leave') return bet;
    rep.bq++; if (bet === u) rep.bok++; else rep.misses.push(`Bet ${bet} unit${bet > 1 ? 's' : ''} at a ${theCount} of ${sg(tc)}. The plan says ${u}.`);
    rep.exp += bet * UNIT * edgeNow() / 100;
    const warn = bad ? `The plan was to leave: ${sg(tc)} is at or below ${sg(LEAVE)}. Staying costs a little on every hand.` : bet === u ? '' : bet > u ? `That's more than the plan for ${sg(tc)} (${u}). Betting big without the edge is how the house wins.` : `At ${sg(tc)} the plan is ${u}. Small bets are safe, but this is when you're meant to win it back.`;
    if (S.coach !== 'solo') talk(warn || (S.coach === 'full' ? 'Good bet. Watch the small numbers on the cards: they\'re what you\'d be adding in your head.' : 'Good bet. Keep counting.'));
    return bet * UNIT;
  }

  async function playMine() {
    const up = CT.val(dealer[0].rank);
    for (let i = 0; i < hands.length; i++) {
      const h = hands[i]; active = i;
      if (h.cards.length === 1) { await wait(350); if (!alive()) return; h.cards.push(take()); draw(); }
      while (true) {
        const v = CT.handInfo(h.cards.map(c => c.rank)); if (v.total >= 21 || h.done) break;
        const o = { h17: S.h17, canDouble: h.cards.length === 2, canSplit: !!v.pair && hands.length < 4 }, tc = nNow(), rec = PL.best(v, up, o, tc, S.index), ranks = h.cards.map(c => c.rank), keys = ['H', 'S', o.canDouble && 'D', o.canSplit && 'P'].filter(Boolean);
        draw(); offer(keys.map(k => [CT.NAME[k], k, S.coach === 'full' && k === rec.act ? 'primary' : '']));
        if (S.coach === 'full') talk(`<b class="gold">${CT.NAME[rec.act]}.</b> ${CT.why(v, up, rec, tc, theCount)}`, oddsLine(ranks, up, o, eqNow(), keys), listNote(ranks, up, o, rec.act));
        else if (S.coach === 'ask') { acts.append(el('button', { onclick: () => talk(`<b class="gold">Hint:</b> ${up >= 2 && up <= 6 ? 'the dealer\'s card is weak.' : 'the dealer\'s card is strong.'} ${S.index && PL.find(v, up, o) ? 'This hand is one that changes with the count.' : 'The count doesn\'t change this hand.'}`) }, 'Hint')); }
        const a = await choose(); if (!alive()) return;
        rep.pq++; if (a === rec.act) { rep.pok++; if (S.coach === 'ask') talk('<b class="good">Right play.</b>'); } else { const what = `${handName(v)} against ${CT.aUp(up)} at ${sg(tc)}: you chose ${CT.VERB[a]}, the best play is ${CT.VERB[rec.act]}.`; rep.misses.push(what[0].toUpperCase() + what.slice(1)); if (S.coach !== 'solo') talk(`<b class="bad">The best play was to ${CT.VERB[rec.act]}.</b> ${CT.why(v, up, rec, tc, theCount)}`, oddsLine(ranks, up, o, eqNow(), keys), listNote(ranks, up, o, rec.act)); }
        if (a === 'S') break;
        if (a === 'H') { h.cards.push(take()); draw(); await wait(300); if (!alive()) return; continue; }
        if (a === 'D') { h.bet *= 2; h.cards.push(take()); h.done = true; draw(); await wait(500); if (!alive()) return; break; }
        const ace = h.cards[0].rank === 1, two = { cards: [h.cards.pop()], bet: h.bet, done: ace }; hands.splice(i + 1, 0, two); h.done = ace; draw(); await wait(350); if (!alive()) return; h.cards.push(take()); draw();
      }
      draw(); await wait(250); if (!alive()) return;
    }
    active = -1;
  }

  async function round(recap) {
    seen = []; dealer = dealer || []; const bet = await betPhase(recap); if (bet === null || !alive()) return; if (bet === 'leave') return bet;
    acts.innerHTML = ''; dealer = []; hands = [{ cards: [], bet }]; others = Array.from({ length: S.others }, () => []); holeDown = true; dealing = true; active = -1; const start = rc;
    for (let k = 0; k < 2; k++) {
      for (const o of others) { o.push(take()); draw(); await wait(380); if (!alive()) return; }
      hands[0].cards.push(take()); draw(); await wait(380); if (!alive()) return;
      dealer.push(take(k === 0)); draw(); await wait(380); if (!alive()) return;
    }
    const up = CT.val(dealer[0].rank), my = CT.handInfo(hands[0].cards.map(c => c.rank)), dealerBJ = CT.handInfo(dealer.map(c => c.rank)).bj; let ins = 0, note = '';
    if (up === 1) {
      const tc = nNow(), yes = S.index && tc >= PL.INSURE_AT; draw(); offer([['Take insurance ($' + bet / 2 + ')', true, S.coach === 'full' && yes ? 'primary' : ''], ['No insurance', false, S.coach === 'full' && !yes ? 'primary' : '']]);
      const w = `Insurance only pays when more than one card in three left is a ten. That starts at a ${theCount} of ${sg(PL.INSURE_AT)}, and it's ${sg(tc)} now.`;
      if (S.coach === 'full') talk(`<b class="gold">${yes ? 'Take it.' : 'Say no.'}</b> ${w}${my.bj && !yes ? ' That goes for "even money" on your blackjack too: it\'s the same bet with a nicer name.' : ''}`); else talk('The dealer shows an ace. Insurance?');
      const a = await choose(); if (!alive()) return; ins = a ? bet / 2 : 0; rep.pq++; if (a === yes) rep.pok++; else { rep.misses.push(`${a ? 'Took' : 'Turned down'} insurance at a ${theCount} of ${sg(tc)}.`); if (S.coach !== 'solo') note = `About that insurance: ${w}`; }
    }
    if (!dealerBJ) {
      for (const o of others) { while (true) { const h = CT.handInfo(o.map(c => c.rank)); if (h.total >= 21) break; const a = CT.basic(h, up, { h17: S.h17, canDouble: false, canSplit: false }); if (a === 'S') break; o.push(take()); draw(); await wait(320); if (!alive()) return; } }
      if (!my.bj) await playMine(); if (!alive()) return;
    }
    acts.innerHTML = ''; await wait(300); if (!alive()) return;
    holeDown = false; see(dealer[1]); draw(); await wait(500); if (!alive()) return;
    const live = hands.some(h => CT.handInfo(h.cards.map(c => c.rank)).total <= 21) && !my.bj, otherLive = others.some(o => CT.handInfo(o.map(c => c.rank)).total <= 21);
    if (!dealerBJ && (live || otherLive)) while (true) { const d = CT.handInfo(dealer.map(c => c.rank)); if (d.total > 17 || (d.total === 17 && !(d.soft && S.h17))) break; dealer.push(take()); draw(); await wait(450); if (!alive()) return; }
    const d = CT.handInfo(dealer.map(c => c.rank)); let net = 0;
    for (const h of hands) { const v = CT.handInfo(h.cards.map(c => c.rank)), bj = v.bj && hands.length === 1; h.win = bj && d.bj ? 0 : bj ? h.bet * 1.5 : d.bj || v.total > 21 ? -h.bet : d.total > 21 || v.total > d.total ? h.bet : v.total === d.total ? 0 : -h.bet; h.res = h.win > 0 ? `${bj ? 'Blackjack! ' : 'Won '}${cash(h.win)}` : h.win < 0 ? `Lost ${cash(-h.win)}` : 'Push'; net += h.win; }
    if (ins) net += d.bj ? ins * 2 : -ins;
    S.bank += net; rep.won += net; rep.rounds++; rounds++; dealing = false; keep(); draw();
    if (S.coach === 'full' && rounds >= 10 && S.plan === 'hilo' && !Store.d.done.l9) { Store.d.done.l9 = 1; Store.save(); }
    const out = [`<b class="${net > 0 ? 'good' : net < 0 ? 'bad' : 'gold'}">${net > 0 ? `You won ${cash(net)}.` : net < 0 ? `You lost ${cash(-net)}.` : 'Even.'}</b>${ins ? (d.bj ? ' Insurance paid.' : ' Insurance lost.') : ''} ${note}`];
    if (S.coach === 'full' && !PL.div) out.push(`The cards in that hand add up to ${sg(rc - start)}. The count went from ${sg(start)} to <b>${sg(rc)}</b>.`);
    else if (S.coach === 'full') { const lo = seen.filter(c => CT.tag(c.rank) > 0).length, hi = seen.filter(c => CT.tag(c.rank) < 0).length; out.push(`That hand used ${lo} low and ${hi} high card${hi === 1 ? '' : 's'}: +${lo} and −${hi} is ${sg(lo - hi)}. The running count went from ${sg(start)} to <b>${sg(rc)}</b>.`); }
    return out;
  }

  function report() {
    const line = (a, b, t) => b ? statEl(t, `${a} of ${b}`, a === b ? 'good' : a / b >= 0.9 ? 'gold' : 'bad') : null;
    talk(el('h3', null, 'End of the shoe'), el('div.stats', null, line(rep.cok, rep.cq, 'Counts right'), line(rep.bok, rep.bq, 'Bets on plan'), line(rep.pok, rep.pq, 'Plays right'), line(rep.lok, rep.lq, 'Bad shoes left'), statEl('Result', (rep.won > 0 ? '+' : '') + cash(rep.won), rep.won < 0 ? 'bad' : 'good'), statEl('What your bets were worth', (rep.exp > 0 ? '+' : rep.exp < 0 ? '−' : '') + '$' + Math.abs(rep.exp).toFixed(2), rep.exp < 0 ? 'bad' : 'good')),
      el('p.note', null, `"What your bets were worth" is the average result for bets like yours at those counts. The gap between that and your result is luck. Over a few hundred shoes, luck fades and that number is what's left.${rep.peeks ? ` You looked at the count ${rep.peeks} time${rep.peeks > 1 ? 's' : ''}.` : ''}`),
      rep.misses.length ? el('div', null, el('h4', null, 'Worth another look'), el('ul', null, rep.misses.slice(0, 8).map(m => el('li', null, m))), rep.misses.length > 8 ? el('p.note', null, `And ${rep.misses.length - 8} more.`) : null) : el('p.good', null, 'No mistakes. Try a harder coach setting.'));
  }

  async function loop() {
    newShoe(); asked = START; draw(); let recap = [];
    while (alive()) {
      recap = await round(recap); if (!recap || !alive()) return;
      if (recap === 'leave') { talk('You leave the table and find a fresh shoe.'); offer([['See the shoe report', 1, 'primary']]); await choose(); if (!alive()) return; report(); offer([['Next shoe', 1, 'primary']]); await choose(); if (!alive()) return; newShoe(); asked = START; recap = [`Fresh shoe. The count goes back to <b>${sg(START)}</b>.`]; continue; }
      if (used >= cut) { offer([['See the shoe report', 1, 'primary']]); talk(...recap, 'The cut card is out, so the dealer will shuffle. That wipes the count.'); await choose(); if (!alive()) return; report(); offer([['Next shoe', 1, 'primary']]); await choose(); if (!alive()) return; newShoe(); asked = START; recap = [`Fresh shoe. The count goes back to <b>${sg(START)}</b>.`]; }
    }
  }
  const restart = () => { keep(); const p = root.parentNode; if (p) { const n = tablePage(); p.replaceChild(n, root); } };
  setBox.append(el('div.fields', { style: 'margin-top:14px' },
    labelled('Coach', selectEl(Object.entries(COACH).map(([k, v]) => [k, v[0]]), S.coach, v => { S.coach = v; restart(); })), labelled('Strategy', selectEl(Object.keys(STRATS).map(k => [k, CT.PLANS[k].name]), S.plan, v => { S.plan = v; restart(); })), labelled('Decks', selectEl([[6, '6 decks'], [8, '8 decks']], S.decks, v => { S.decks = +v; restart(); })),
    labelled('Other players', selectEl([[0, 'None'], [1, '1 player'], [2, '2 players']], S.others, v => { S.others = +v; restart(); })), labelled('Dealing speed', selectEl([[1, 'Relaxed'], [0.5, 'Normal'], [0.2, 'Casino fast']], S.speed, v => { S.speed = +v; keep(); })),
    checkEl('Dealer hits soft 17', S.h17, v => { S.h17 = v; restart(); }), checkEl('Use count-based plays', S.index, v => { S.index = v; restart(); }), checkEl(`Leave bad shoes (${PL.name})`, leaving, v => { S.leave[S.plan] = v; restart(); })),
    el('p.note', { style: 'margin-top:12px' }, 'Changing a setting (except speed) starts a new shoe. Blackjack pays 3 to 2, you can double any two cards and after a split, split up to four hands, split aces get one card each, and three quarters of the shoe is dealt.'));
  setTimeout(() => { if (root.isConnected && me === tableRun) loop(); });
  const modes = el('div.modes', null, el('div.toggle', { role: 'group', ariaLabel: 'Coach' }, Object.entries(COACH).map(([k, v]) => el('button' + (k === S.coach ? '.on' : ''), { onclick: () => { S.coach = k; restart(); } }, v[0]))), el('span.note', null, COACH[S.coach][1]));
  const note = el('div.note', { html: STRATS[S.plan]() }), les = STRAT_LESSON[S.plan]; if (les && !Store.d.done[les]) note.append(' ', el('a', { href: '#learn/' + les }, 'Take the lesson first'));
  const strat = el('div.modes', null, el('div.toggle', { role: 'group', ariaLabel: 'Strategy' }, Object.keys(STRATS).map(k => el('button' + (k === S.plan ? '.on' : ''), { ariaPressed: String(k === S.plan), onclick: () => { S.plan = k; restart(); } }, CT.PLANS[k].name))), note); strat.classList.add('strat');
  root.prepend(strat, modes); return root;
}
