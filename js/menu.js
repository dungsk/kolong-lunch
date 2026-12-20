// 뭐 먹지 결정소, the screen. What to eat and how the ladder runs is decided in menu-core.js.
import { MENUS, WANTS, MEALS, choose, deal, ladder, down, eul, i_ga } from './menu-core.js';
import { pic } from '../../kolong/js/friends.js';

const $ = id => document.getElementById(id), KEY = 'kolong-menu-v1', calm = matchMedia('(prefers-reduced-motion:reduce)').matches, log = k => { try { count(k); } catch { /* counter blocked */ } };
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; }, svg = (tag, at = {}, ...kids) => { const n = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const [k, v] of Object.entries(at)) n.setAttribute(k, v); n.append(...kids); return n; };
// { ate: [[date, name]], names: [] }
let store = { ate: [], names: [] }; try { const s = JSON.parse(localStorage.getItem(KEY)); if (Array.isArray(s?.ate) && Array.isArray(s.names)) store = s; } catch { /* first visit */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch { /* private window */ } }, day = (n = 0) => { const d = new Date(Date.now() - n * 864e5); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

/* ---------- dishes: eight shapes, two colours each ---------- */
const INK = '#2a1a14', line = { stroke: INK, 'stroke-width': 5, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, p = (d, fill = 'none', more = {}) => svg('path', { d, fill, ...line, ...more }), c = (cx, cy, r, fill, more = {}) => svg('circle', { cx, cy, r, fill, ...line, ...more }), o = (cx, cy, rx, ry, fill) => svg('ellipse', { cx, cy, rx, ry, fill, ...line });
const steam = () => [p('M78 34c-8-8 8-14 0-24'), p('M100 30c-8-8 8-14 0-24'), p('M122 34c-8-8 8-14 0-24')], bowl = fill => p('M30 72h140c0 44-30 66-70 66s-70-22-70-66z', fill);
const SHAPE = {
  soup: (a, b) => [...steam(), p('M18 74h24M158 74h24', 'none', { 'stroke-width': 13 }), bowl('#4a403c'), o(100, 72, 70, 20, a), c(78, 70, 8, b), c(104, 76, 9, b), c(128, 68, 7, b)],
  noodle: (a, b) => [p('M128 4 112 70M150 8 124 72'), bowl('#f7f3ea'), o(100, 72, 70, 20, a), p('M52 72c10-12 20 12 30 0s20 12 30 0 20 12 30 0', 'none', { stroke: '#f3cf7a', 'stroke-width': 8 }), p('M60 80c10-8 18 8 28 0s18 8 28 0 14 6 22 0', 'none', { stroke: '#f3cf7a', 'stroke-width': 7 }), c(84, 66, 8, b), c(112, 72, 9, b), p('M46 108h108', 'none', { stroke: '#d8452e' })],
  rice: (a, b) => [p('M44 74c4-46 108-46 112 0z', '#fffaf0'), p('M62 58c10-34 68-32 76 2-12 14-62 16-76-2z', a), c(88, 46, 6, b), c(110, 52, 7, b), bowl('#5f93c9'), p('M30 72h140')],
  plate: (a, b) => [o(100, 100, 84, 34, '#f7f3ea'), o(100, 94, 60, 22, a), c(78, 86, 10, b), c(104, 96, 11, b), c(126, 84, 9, b), c(98, 78, 7, b)],
  fry: (a, b) => [o(100, 112, 84, 26, '#f7f3ea'), p('M40 104c-4-34 24-58 52-50 34 10 44 26 40 52-28 10-62 10-92-2z', a), p('M62 96 74 64M86 102l8-38M110 100l4-30'), c(150, 100, 14, b), c(142, 84, 10, b)],
  roll: (a, b) => [o(100, 122, 86, 18, '#f7f3ea'), ...[50, 100, 150].flatMap(x => [c(x, 88, 27, a), c(x, 88, 18, '#fffaf0'), c(x, 88, 8, b)])],
  bread: (a, b) => [p('M36 72c0-60 128-60 128 0z', a), p('M30 74c12 18 22-4 35 8s22-10 35 2 22-12 35-2 22-10 35-8v14H30z', b), p('M36 92h128v12c0 18-12 26-28 26H64c-16 0-28-8-28-26z', a), c(78, 44, 2, '#fff'), c(102, 36, 2, '#fff'), c(126, 46, 2, '#fff')],
  grill: (a, b) => [p('M60 34c-10-10 8-14 0-26M140 34c-10-10 8-14 0-26'), o(100, 92, 84, 40, '#5a5450'), p('M28 84h144M24 100h152'), p('M46 78c12-16 30-4 44-12 6 10 2 20-8 24-16 6-34 4-36-12z', a), p('M100 96c14-16 34-6 50-14 4 12-2 20-12 24-18 6-36 4-38-10z', a), p('M54 78c10-4 18 0 28-6M110 98c10-4 20 0 30-6', 'none', { stroke: b })],
};
const dish = m => svg('svg', { viewBox: '0 0 200 144', 'aria-hidden': 'true' }, ...SHAPE[m.dish](m.a, m.b));

/* ---------- 골라 줘 ---------- */
const hour = new Date().getHours(); let meal = hour >= 21 || hour < 4 ? 'n' : hour >= 15 ? 'd' : 'm', want = new Set(), no = [], now = null, rolling = 0;
const bear = (say, mood = 'happy') => { $('bearFace').src = pic('mungchi', mood); $('bearSay').textContent = say; $('bearFace').classList.toggle('mad', mood === 'mad'); }, press = () => { for (const b of $('meals').children) b.setAttribute('aria-pressed', String(b.dataset.k === meal)); for (const b of $('wants').children) b.setAttribute('aria-pressed', String(want.has(b.dataset.k))); };
const chip = ([k, t], f) => { const b = el('button', { type: 'button', onclick: () => { f(k); press(); } }, t); b.dataset.k = k; return b; };
$('meals').append(...Object.entries(MEALS).map(x => chip(x, k => { meal = k; }))); $('wants').append(...Object.entries(WANTS).map(x => chip(x, k => { want.has(k) ? want.delete(k) : want.add(k); if (want.has(k)) for (const no of { c: 'h', h: 'c', f: 'l', l: 'f', a: 'g', g: 'a' }[k] || '') want.delete(no); })));
function idle() { clearTimeout(rolling); now = null; no = []; bear('배고파? 나도. 내가 정해 줄게'); $('dish').replaceChildren(dish(MENUS[Math.floor(Math.random() * MENUS.length)])); $('menu').textContent = '???'; $('why').textContent = '아래에서 고르고 눌러'; $('ask').hidden = $('roll').hidden = false; $('after').hidden = $('near').hidden = true; press(); last(); }
const recent = () => store.ate.filter(([d]) => d > day(6)).map(([, n]) => n), last = () => { const l = store.ate.slice(-3).reverse(); $('log').textContent = l.length ? `요즘 먹은 것: ${l.map(x => x[1]).join(', ')}. 6일 동안은 안 골라 줄게` : ''; };
function roll() {
  log('menu'); $('ask').hidden = $('roll').hidden = $('near').hidden = true; $('after').hidden = true; $('why').textContent = ''; bear(no.length ? '알았어, 다른 거...' : '음... 냄새가 난다...', 'wow'); const { menu, why } = choose({ meal, want: [...want], recent: recent(), no }), flips = calm ? 0 : 13; let i = 0;
  (function spin() { if (i++ < flips) { const m = MENUS[Math.floor(Math.random() * MENUS.length)]; $('menu').textContent = m.name; if (i % 2) $('dish').replaceChildren(dish(m)); rolling = setTimeout(spin, 35 + i * i * .75); return; } now = menu; const d = dish(menu); d.classList.add('drop'); $('dish').replaceChildren(d); $('menu').textContent = menu.name; $('why').textContent = why; const forced = no.length >= 3; bear(forced ? `세 번이나 싫다고 했지. ${eul(menu.name)} 안 먹으면 굶어` : menu.say, forced ? 'mad' : 'smug'); $('after').hidden = false; $('nope').hidden = forced; $('nope').textContent = ['싫어', '이것도 싫어', '진짜 싫어'][no.length] || ''; navigator.vibrate?.(25); })();
}
$('roll').onclick = () => { no = []; roll(); }; $('nope').onclick = () => { no.push(now.name); roll(); }; $('again').onclick = idle;
$('yes').onclick = () => { store.ate = [...store.ate, [day(), now.name]].slice(-30); save(); const q = encodeURIComponent(now.name); $('kakao').href = `https://map.kakao.com/?q=${q}`; $('naver').href = `https://map.naver.com/p/search/${q}`; $('after').hidden = true; $('near').hidden = false; bear('좋아! 내 것도 하나 시켜 줘', 'happy'); last(); };

/* ---------- 월드컵 ---------- */
let field = [], next = [], champ = null;
function cup() { log('menucup'); field = deal(16, meal); next = []; $('champ').hidden = true; $('pairUp').hidden = $('round').hidden = $('cupAsk').hidden = false; bout(); }
function bout() {
  if (!field.length) { if (next.length === 1) return crown(next[0]); field = next; next = []; } const n = field.length + next.length * 2, left = field.length / 2; $('round').textContent = n === 2 ? '결승' : `${n}강, ${n / 2 - left + 1}번째`;
  $('pairUp').replaceChildren(...field.slice(0, 2).map(m => el('button', { type: 'button', className: 'card', onclick: () => { next.push(m); field = field.slice(2); bout(); } }, dish(m), el('span', {}, el('b', {}, m.name), el('small', {}, m.say)))));
}
function crown(m) { champ = m; $('pairUp').hidden = $('round').hidden = $('cupAsk').hidden = true; const b = $('champ'); b.hidden = false; const d = dish(m); d.classList.add('drop'); b.querySelector('.dish').replaceChildren(d); b.querySelector('h2').textContent = m.name; b.querySelector('p').textContent = `열여섯 중에 살아남았어. 뭉치: "${m.say}"`; }
$('cupAgain').onclick = cup; $('cupSend').onclick = async () => { const text = `내 메뉴 월드컵 우승은 ${champ.name}. 너는 뭐 나와?\nhttps://dungsk.github.io/kolong-lunch/menu.html#cup`, b = $('cupSend'); try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); b.textContent = '글을 복사했어'; setTimeout(() => { b.textContent = '친구한테 보내기'; }, 2000); } } catch { /* closed the sheet */ } };

/* ---------- 하나씩 지우기 ---------- */
function wipe() {
  log('menuwipe'); const l = deal(8, meal); let left = 8; const ask = () => { $('wipeAsk').textContent = left > 1 ? `${left - 1}개만 더 지우면 끝` : ''; }; ask();
  $('cards').replaceChildren(...l.map(m => { const b = el('button', { type: 'button', onclick: () => { if (left < 2 || b.disabled) return; b.disabled = true; b.classList.add('out'); left--; ask(); if (left === 1) { const w = [...$('cards').children].find(x => !x.disabled); w.disabled = true; w.classList.add('win'); $('wipeAsk').textContent = `오늘은 ${w.textContent}!`; scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }); } } }, dish(m), m.name); return b; }));
}
$('wipeAgain').onclick = wipe;

/* ---------- 커피 내기 사다리 ---------- */
const COLOR = ['#e0402a', '#2d6fd2', '#2f9a55', '#8a4fc4', '#e08a12', '#0f9aa8', '#d13f8b', '#6b5344']; let names = store.names.length > 1 ? store.names.slice(0, 8) : ['나', '냉이', '휙이', '꼬대표'], running = 0;
function people() { $('names').replaceChildren(...names.map((n, i) => el('input', { value: n, maxLength: 6, ariaLabel: `${i + 1}번째 이름`, oninput: e => { names[i] = e.target.value; } }))); $('less').disabled = names.length < 3; $('plus').disabled = names.length > 7; const was = +$('losers').value || 1; $('losers').replaceChildren(...names.slice(1).map((_, i) => el('option', { value: i + 1 }, `${i + 1}명`))); $('losers').value = Math.min(was, names.length - 1); $('rope').hidden = true; $('paySay').textContent = ''; clearTimeout(running); $('start').disabled = false; }
$('less').onclick = () => { names.pop(); people(); }; $('plus').onclick = () => { names.push(`손님${names.length + 1}`); people(); };
$('start').onclick = () => {
  log('menupay'); clearTimeout(running); names = names.map((n, i) => n.trim() || `${i + 1}번`); store.names = names; save(); const n = names.length, rungs = ladder(n), hit = new Set(); while (hit.size < +$('losers').value) hit.add(Math.floor(Math.random() * n));
  const W = 100 * n, X = i => 50 + i * 100, Y = r => 62 + r * 26, bottom = Y(rungs.length), size = Math.min(25, 12 + n * 2), s = $('ladder'), T = (x, y, t, cls = '') => svg('text', { x, y, 'font-size': size, class: cls }, t); s.setAttribute('viewBox', `0 0 ${W} ${bottom + 46}`);
  s.replaceChildren(...names.map((t, i) => T(X(i), 36, t)), ...names.map((_, i) => svg('line', { x1: X(i), x2: X(i), y1: 50, y2: bottom })), ...rungs.flatMap((r, y) => r.map(x => svg('line', { x1: X(x), x2: X(x + 1), y1: Y(y) + 13, y2: Y(y) + 13 }))), ...names.map((_, i) => T(X(i), bottom + 32, '?', 'q'))); $('rope').hidden = false; $('paySay').textContent = '두근두근...'; $('start').disabled = true; $('rope').scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' });
  const ends = names.map((_, i) => { const way = down(rungs, i), pts = [[X(i), 50]]; way.slice(1).forEach((x, y) => { if (x !== way[y]) pts.push([X(way[y]), Y(y) + 13], [X(x), Y(y) + 13]); }); pts.push([X(way.at(-1)), bottom]); const l = svg('polyline', { points: pts.map(q => q.join()).join(' '), stroke: COLOR[i], opacity: .85 }); s.append(l); const len = l.getTotalLength(); l.style.strokeDasharray = len; l.style.strokeDashoffset = calm ? 0 : len; if (!calm) l.animate([{ strokeDashoffset: len }, { strokeDashoffset: 0 }], { duration: 2400, easing: 'cubic-bezier(.45,.05,.5,1)', fill: 'forwards' }); return way.at(-1); });
  running = setTimeout(() => { s.querySelectorAll('.q').forEach((t, i) => { t.textContent = hit.has(i) ? '산다!' : '공짜'; if (hit.has(i)) t.classList.add('hit'); }); const who = names.filter((_, i) => hit.has(ends[i])); $('paySay').textContent = `${i_ga(who.join(', '))} 산다! 잘 마실게`; $('start').disabled = false; $('start').textContent = '억울하면 한 번 더'; navigator.vibrate?.([40, 40, 90]); }, calm ? 100 : 2500);
};

/* ---------- tabs ---------- */
const VIEW = { pick: idle, cup, wipe, pay: people };
function go(v) { for (const m of document.querySelectorAll('main')) m.hidden = m.id !== v; for (const b of $('tabs').children) b.setAttribute('aria-pressed', String(b.dataset.v === v)); VIEW[v](); }
$('tabs').onclick = e => { const v = e.target.dataset?.v; if (v) { history.replaceState(null, '', v === 'pick' ? location.pathname : '#' + v); go(v); } };
const open = () => go(VIEW[location.hash.slice(1)] ? location.hash.slice(1) : 'pick'); addEventListener('hashchange', open); open();
