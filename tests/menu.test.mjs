import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MENUS, WANTS, MEALS, choose, deal, ladder, down, eun } from '../js/menu-core.js';
const dice = n => { let s = n * 99991 % 2147483647; return () => (s = s * 16807 % 2147483647) / 2147483647; }, DISH = ['soup', 'noodle', 'rice', 'plate', 'fry', 'roll', 'bread', 'grill'];

test('every menu can be drawn, has a meal and something to say', () => {
  assert.ok(MENUS.length >= 100, String(MENUS.length)); assert.equal(new Set(MENUS.map(m => m.name)).size, MENUS.length);
  for (const m of MENUS) { assert.ok(DISH.includes(m.dish), m.name); assert.match(m.a + m.b, /^(#[0-9a-f]{6}){2}$/, m.name); assert.ok([...m.tags].some(t => MEALS[t]), m.name); for (const t of m.tags) assert.ok(WANTS[t] || MEALS[t], `${m.name} ${t}`); assert.ok(m.say.length > 5 && m.say.length < 34, `${m.name}: ${m.say.length}`); }
  for (const meal of Object.keys(MEALS)) assert.ok(MENUS.filter(m => m.tags.includes(meal)).length >= 16, meal);
});
test('a wish is heard: each one alone is always met', () => { for (const meal of ['m', 'd']) for (const w of Object.keys(WANTS)) for (let i = 1; i < 60; i++) assert.ok(choose({ meal, want: [w] }, dice(i * 91)).menu.tags.includes(w), `${meal} ${w}`); });
test('not what was refused, not what was eaten this week, and not always the same', () => {
  const seen = new Set(); let no = []; for (let i = 1; i < 30; i++) { const { menu, why } = choose({ meal: 'm', want: ['a'], no, recent: ['라면', '김밥'] }, dice(i * 7)); assert.ok(!no.includes(menu.name) && !['라면', '김밥'].includes(menu.name)); assert.ok(why); no = [...no, menu.name]; seen.add(menu.name); } assert.equal(seen.size, 29);
  assert.ok(new Set(Array.from({ length: 60 }, (_, i) => choose({ meal: 'm', want: ['c'] }, dice(i * 13 + 1)).menu.name)).size > 8);
});
test('a cup of sixteen different menus', () => { for (const meal of Object.keys(MEALS)) { const l = deal(16, meal, dice(4)); assert.equal(new Set(l.map(m => m.name)).size, 16); assert.ok(l.every(m => m.tags.includes(meal))); } });
test('the ladder: everybody lands on a place of their own, and no post is left alone', () => {
  for (let n = 2; n <= 8; n++) for (let i = 1; i < 80; i++) { const r = ladder(n, dice(i * 31 + n)); assert.deepEqual(Array.from({ length: n }, (_, x) => down(r, x).at(-1)).sort(), Array.from({ length: n }, (_, x) => x)); for (const row of r) for (const x of row) { assert.ok(x < n - 1); assert.ok(!row.includes(x + 1), 'two rungs touch'); } for (let x = 0; x < n - 1; x++) assert.ok(r.some(row => row.includes(x)), 'a post with no rung'); }
});
test('particles', () => { assert.equal(eun('라면'), '라면은'); assert.equal(eun('피자'), '피자는'); });
