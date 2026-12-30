'use strict';
/* Shared screen pieces */
const $ = id => document.getElementById(id);
const SUITS = [{ s: '♠' }, { s: '♥', red: 1 }, { s: '♦', red: 1 }, { s: '♣' }];
const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const randInt = n => { const m = Math.floor(4294967296 / n) * n, a = new Uint32Array(1); do crypto.getRandomValues(a); while (a[0] >= m); return a[0] % n; };
const pick = a => a[randInt(a.length)];
const randCard = () => ({ rank: 1 + randInt(13), suit: randInt(4) });
const sg = CT.signed;
const cents = x => (x < 0 ? '−' : '+') + Math.abs(x * 100).toFixed(Math.abs(x) < 0.0995 ? 1 : 0) + '¢';
const cash = n => (n < 0 ? '−$' : '$') + Math.abs(Math.round(n)).toLocaleString('en-US');
const pct = (x, d = 1) => (x < 0 ? '−' : '') + Math.abs(x).toFixed(d) + '%';
const sleep = ms => new Promise(r => setTimeout(r, ms));

// el('div.cls', {props}, ...children). Strings in children become plain text.
function el(spec, props, ...kids) {
  const [tagName, ...cls] = spec.split('.'), e = document.createElement(tagName || 'div');
  if (cls.length) e.className = cls.join(' ');
  if (props) for (const k in props) { if (k === 'html') e.innerHTML = props[k]; else if (k === 'style') e.style.cssText = props[k]; else if (k in e) e[k] = props[k]; else e.setAttribute(k, props[k]); }
  for (const c of kids.flat()) if (c != null && c !== false) e.append(c);
  return e;
}
const html = s => el('div', { html: s });

function cardEl(c, o = {}) {
  const red = c && SUITS[c.suit].red;
  const e = el('div.card' + (o.size ? '.' + o.size : '') + (o.down ? '.back' : red ? '.red' : '') + (o.deal ? '.deal' : ''));
  if (o.down) { e.setAttribute('aria-label', 'face-down card'); return e; }
  const r = RANKS[c.rank - 1], s = SUITS[c.suit].s;
  e.innerHTML = `<div class="corner">${r}<small>${s}</small></div><div class="pip">${s}</div><div class="corner br">${r}<small>${s}</small></div>`;
  e.setAttribute('aria-label', r + s);
  if (o.tag) { const t = o.tag === true ? CT.tag(c.rank) : o.tag(c); e.append(el('span.tagb' + (t > 0 ? '.p' : t < 0 ? '.m' : ''), null, sg(t))); }
  return e;
}
const cardsRow = (cs, o = {}) => el('div.cards' + (o.mid ? '.mid' : ''), null, cs.map(c => cardEl(c, o)));

/* Saved progress */
const Store = {
  KEY: 'countTrainer.v1', d: null,
  load() { let x = null; try { x = JSON.parse(localStorage.getItem(this.KEY)); } catch (e) {} const ok = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}; x = ok(x); this.d = { done: ok(x.done), drill: ok(x.drill), set: ok(x.set) }; },
  save() { try { localStorage.setItem(this.KEY, JSON.stringify(this.d)); } catch (e) {} },
  tally(name, ok) { const t = this.d.drill[name] && Number.isFinite(this.d.drill[name].n) ? this.d.drill[name] : (this.d.drill[name] = { n: 0, ok: 0, run: 0, best: 0 }); t.n++; if (ok) { t.ok++; t.run++; t.best = Math.max(t.best, t.run); } else t.run = 0; this.save(); return t; },
};
Store.load();

/* Number picker with + and − buttons */
function stepper(start = 0, step = 1, min = -99, max = 999) {
  let v = start; const out = el('output', null, ''), show = () => { out.textContent = step < 1 ? String(v) : sg(v); };
  const move = d => { v = Math.min(max, Math.max(min, v + d)); show(); };
  const box = el('div.stepper', null, el('button', { type: 'button', ariaLabel: 'Lower', onclick: () => move(-step) }, '−'), out, el('button', { type: 'button', ariaLabel: 'Higher', onclick: () => move(step) }, '+'));
  show();
  return { box, get value() { return v; }, set value(x) { v = x; show(); }, move, lock() { box.querySelectorAll('button').forEach(b => { b.disabled = true; }); } };
}

/* Discard tray: a picture of how many cards have been used */
function tray(used, decks, marks) {
  const f = Math.min(1, used / (decks * 52)), box = el('div.box', { role: 'img', ariaLabel: `Discard tray, about ${(Math.round(used / 26) / 2)} of ${decks} decks used` }, el('div.fill', { style: `height:${f * 100}%` }));
  if (marks) for (let i = 1; i < decks; i++) box.append(el('div.mark', { style: `bottom:${i / decks * 100}%` }, el('em', null, String(i))));
  return el('div.tray', null, box, el('div.note', null, `Discard tray for a ${decks}-deck shoe.`, el('br'), marks ? 'The dashed lines mark each full deck.' : 'A full tray would mean every deck is used.'));
}

/* Edge by true count, from the simulated hands */
const edgeAt = (tc, key = '6|0.75|s17|1') => { const t = Math.max(-10, Math.min(10, tc)); return DATA.bins[key][t + 10][1] * 100; };
function edgeBars(from, to, now) {
  const box = el('div.bars');
  for (let t = from; t <= to; t++) {
    const e = edgeAt(t), w = Math.min(50, Math.abs(e) * 14);
    box.append(el('div.b' + (t === now ? '.now' : ''), null, el('span', null, sg(t)), el('div.lane', null, el('i', { style: `width:${w}%;${e < 0 ? 'right:50%;background:#b3262d' : 'left:50%;background:#2f9a59'}` })), el('span' + (e < 0 ? '.bad' : '.good'), null, (e > 0 ? '+' : '') + pct(e))));
  }
  return box;
}

/* Asks questions one after another and explains each answer.
   A question: { ask, view, choices:[[label,value]] or num:{start,step}, answer, hint, why, quick } */
function quiz({ gen, need = 0, name, onDone }) {
  const box = el('div.quiz'); let right = 0, total = 0, q, locked = false, stop = false, finished = false;
  const next = () => {
    if (stop) return;
    q = gen(); locked = false; box.innerHTML = '';
    const score = el('div.score', null, el('span', null, need ? `${Math.min(right, need)} of ${need} right` : total ? `${right} of ${total} right this time` : 'Take your time.'), el('span', null, name && Store.d.drill[name] ? `Best run: ${Store.d.drill[name].best}` : ''));
    const fb = el('div.fb', { role: 'status' }), picks = el('div.picks'); let st = null;
    const mark = (v, btn) => {
      if (locked) return; locked = true; total++;
      const ok = v === q.answer; if (ok) right++; if (name) Store.tally(name, ok);
      if (btn) { btn.classList.add(ok ? 'right' : 'wrong'); picks.querySelectorAll('button').forEach(b => { b.disabled = true; if (b.dataset.v === String(q.answer)) b.classList.add('right'); }); }
      if (st) { st.lock(); okBtn.disabled = true; }
      hintBtn.hidden = true;
      fb.innerHTML = ''; fb.append(el('b' + (ok ? '.good' : '.bad'), null, ok ? 'Right. ' : `Not quite. It's ${q.show ? q.show(q.answer) : q.answer}. `), el('span', { html: q.why || '' }));
      const won = need && right >= need && !finished; if (won) { finished = true; if (onDone) onDone(); }
      if (ok && q.quick && !won) { setTimeout(() => { if (locked && box.isConnected) next(); }, 420); return; }
      const nb = el('button.primary', { onclick: next, style: 'margin-top:12px;display:block' }, need && finished ? 'Keep practising' : 'Next one');
      fb.append(nb); if (!won) nb.focus({ preventScroll: true });
    };
    let okBtn = null;
    if (q.choices) for (const [l, v] of q.choices) { const b = el('button', { type: 'button' }, l); b.dataset.v = String(v); b.onclick = () => mark(v, b); picks.append(b); }
    else { st = stepper(q.num.start || 0, q.num.step || 1, q.num.min, q.num.max); okBtn = el('button.primary', { onclick: () => mark(st.value) }, 'Check'); picks.append(st.box, okBtn); }
    const hintBtn = el('button', { type: 'button', style: 'margin-top:12px', onclick: () => { fb.innerHTML = ''; fb.append(el('span.gold', null, 'Hint: '), el('span', { html: q.hint })); } }, 'Give me a hint');
    if (!q.hint) hintBtn.hidden = true;
    box.append(score, el('div.view', null, q.view || ''), el('div.ask', null, q.ask), picks, hintBtn, fb);
    box._st = st; box._ok = () => okBtn && !okBtn.disabled && okBtn.click();
  };
  box.addEventListener('keydown', e => {
    if (e.target.tagName === 'BUTTON' && e.key === 'Enter') return;
    if (box._st && !locked) { if (e.key === 'ArrowUp') { box._st.move(1); e.preventDefault(); } if (e.key === 'ArrowDown') { box._st.move(-1); e.preventDefault(); } if (e.key === 'Enter') box._ok(); }
  });
  next();
  return box;
}

const labelled = (text, input) => el('label', null, text, input);
const selectEl = (opts, value, onchange) => { const s = el('select', null, opts.map(([v, l]) => el('option', { value: String(v) }, l))); s.value = String(value); s.onchange = () => onchange && onchange(s.value); return s; };
const checkEl = (text, on, onchange) => { const i = el('input', { type: 'checkbox', checked: on }); i.onchange = () => onchange(i.checked); return el('label.check', null, i, text); };
const statEl = (label, value, cls) => el('div.stat', null, el('small', null, label), el('b' + (cls ? '.' + cls : ''), null, value));
const deckWord = d => d === 0.5 ? 'half a deck' : d === 1 ? '1 deck' : (d % 1 ? Math.floor(d) + '½' : d) + ' decks';
