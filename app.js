'use strict';
const PAGES = [['learn', 'Learn', learnPage], ['practice', 'Drills', practicePage], ['table', 'Practice table', tablePage], ['calc', 'Calculators', calcPage], ['check', 'Do tutorials work?', checkPage]];
function route() {
  const [p, sub] = location.hash.slice(1).split('/'), page = PAGES.find(x => x[0] === p) || PAGES[0];
  tableRun++;
  $('nav').innerHTML = ''; PAGES.forEach(x => { const a = el('a' + (x === page ? '.on' : ''), { href: '#' + x[0] }, x[1]); if (x === page) a.setAttribute('aria-current', 'page'); $('nav').append(a); });
  const m = $('main'); m.innerHTML = ''; m.append(page[2](sub)); document.title = page[1] + ' · Card Counting Trainer'; window.scrollTo(0, 0);
}
window.addEventListener('hashchange', route);
route();
