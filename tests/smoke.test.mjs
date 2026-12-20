import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { access, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { backupText, newState } from '../js/core.js';
import { lunchPlaces } from './fixtures.mjs';
import { openBrowser, until } from './browser.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const contentTypes = {
  html: 'text/html; charset=utf-8', css: 'text/css', js: 'application/javascript',
  webp: 'image/webp', png: 'image/png', webmanifest: 'application/manifest+json'
};
const artifact = name => resolve(root, 'artifacts', name);

test('375px browser smoke: lunch flow and gated developer notes', { timeout: 180000 }, async t => {
  const folders = ['css', 'js', 'sprites'];
  const assets = ['index.html', 'menu.html', 'manifest.webmanifest', 'sw.js', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
  for (const folder of folders) {
    for (const name of await readdir(resolve(root, folder))) {
      if (Object.hasOwn(contentTypes, name.split('.').at(-1))) assets.push(folder + '/' + name);
    }
  }
  const files = new Map(await Promise.all(assets.map(async name => ['/' + name, await readFile(resolve(root, name))])));
  files.set('/', files.get('/index.html'));
  const fixtureModule = 'export const RESTAURANTS = ' + JSON.stringify(lunchPlaces) + ';';
  let fixture = false;
  const server = createServer((request, response) => {
    const path = new URL(request.url, 'http://localhost').pathname;
    const body = fixture && path === '/js/restaurants.js' ? fixtureModule : files.get(path);
    if (!body) { response.writeHead(404).end(); return; }
    const type = path === '/' ? contentTypes.html : contentTypes[path.split('.').at(-1)];
    response.writeHead(200, { 'content-type': type, 'cache-control': 'no-store' }).end(body);
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => { server.closeAllConnections(); server.close(); });
  const origin = 'http://127.0.0.1:' + server.address().port;
  const browser = await openBrowser(t);
  const { click, call, send, evaluate, events, profile } = browser;
  const screen = async heading => until(async () => {
    const actual = await evaluate("document.querySelector('main h2')?.textContent");
    assert.equal(actual, heading, JSON.stringify(events.filter(item => ['Runtime.exceptionThrown', 'Log.entryAdded', 'Network.loadingFailed'].includes(item.method)).map(item => [item.method, item.params.response?.url, item.params.response?.status, item.params.entry?.text, item.params.exceptionDetails?.exception?.description, item.params.errorText]).slice(-20)));
    const widths = await evaluate('[innerWidth, document.documentElement.scrollWidth, document.body.scrollWidth]');
    assert.deepEqual(widths, [375, 375, 375], 'horizontal overflow at ' + heading);
  });
  const named = label => click('main button', label);
  const go = view => click('nav [data-view="' + view + '"]');
  const fill = (selector, value) => call((selector, value) => {
    const input = document.querySelector(selector);
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }, selector, value);
  const saveScreenshot = async name => {
    if (await access(artifact(name)).then(() => true, () => false)) return;
    await evaluate('window.scrollTo(0, 0)');
    const image = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
    await mkdir(resolve(root, 'artifacts'), { recursive: true });
    await writeFile(artifact(name), Buffer.from(image.data, 'base64'));
  };
  const ledger = () => evaluate("JSON.parse(localStorage.getItem('kolong-bones'))");
  const saved = () => evaluate("JSON.parse(localStorage.getItem('kolong-lunch-v1')).state");

  await send('Page.addScriptToEvaluateOnNewDocument', { source: `
    window.devnotesAccess = [];
    for (const method of ['getItem', 'setItem', 'removeItem']) {
      const original = Storage.prototype[method];
      Storage.prototype[method] = function (key, ...values) {
        if (String(key).startsWith('kolong-devnotes')) devnotesAccess.push(method);
        return original.call(this, key, ...values);
      };
    }
  ` });
  const checkNormalMode = async () => {
    assert.equal(await evaluate("!!document.querySelector('#lunch-dev, .devnotes, #devnotesCss, link[href*=\"devnotes.css\"]')"), false);
    assert.deepEqual(await evaluate('devnotesAccess'), []);
  };

  await send('Page.navigate', { url: origin + '/' });
  await screen('오늘 뭐 먹지');
  await checkNormalMode();
  const catalogueName = '몽키스돈가스 광화문본점';
  const checkApproximateDistance = async () => {
    const facts = await evaluate("document.querySelector('main .place-facts').textContent");
    assert.match(facts, /152m \/ 도보 약 3분/);
    assert.match(facts, /건물 좌표로 어림한 거리예요/);
  };
  assert.equal(await evaluate("document.getElementById('recommend-name').textContent"), catalogueName);
  await checkApproximateDistance();
  await go('list');
  await screen('식당 목록');
  await fill('#restaurant-search', catalogueName);
  assert.equal(await evaluate("document.querySelector('main .lunch-place-link').textContent"), catalogueName);
  await checkApproximateDistance();
  await click('main .lunch-place-link');
  await screen(catalogueName);
  await checkApproximateDistance();

  fixture = true;
  await send('Page.navigate', { url: origin + '/?fixture' });
  await until(async () => assert.equal(await evaluate("document.getElementById('recommend-name')?.textContent"), lunchPlaces[0].name));
  await screen('오늘 뭐 먹지');
  assert.equal(await evaluate("document.querySelector('.map-links a').rel"), 'noopener noreferrer');
  await saveScreenshot('smoke-recommend-375.png');

  await click('#reroll');
  const alternative = await evaluate("document.getElementById('recommend-name').textContent");
  assert.equal(alternative, lunchPlaces[1].name);
  await click('#recommend-detail');
  await screen(alternative);
  await fill('#new-tag', '다시 갈 곳');
  await fill('#place-memo', '시험 메모');
  await fill('#place-rating', '5');
  await named('내 정보 저장');
  await until(async () => assert.match(await evaluate("document.querySelector('.place-facts').textContent"), /시험 메모/));
  await named('여기 갔어');
  await screen('방문 기록');
  assert.match(await evaluate("document.getElementById('visit-days').textContent"), new RegExp(alternative));
  const firstLedger = await ledger();
  assert.equal(firstLedger.pending.length, 1);
  assert.match(firstLedger.pending[0].id, /^lunch:\d{4}-\d{2}-\d{2}$/);
  assert.equal(firstLedger.pending[0].n, 10);

  await go('recommend');
  await screen('오늘 뭐 먹지');
  await click('#quick-visit');
  await screen('방문 기록');
  assert.equal((await saved()).visits.length, 2);
  assert.deepEqual(await ledger(), firstLedger);

  await go('list');
  await screen('식당 목록');
  await fill('#restaurant-search', '정식');
  assert.equal(await evaluate("document.querySelectorAll('main .lunch-place-link').length"), 1);
  await click('main .lunch-place-link');
  await screen(alternative);
  await named('숨기기');
  await screen('식당 목록');
  assert.equal(await evaluate("document.querySelectorAll('main .lunch-place-link').length"), 0);
  await named('식당 추가');
  await screen('식당 추가');
  await fill('#new-name', '내 시험 식당');
  await named('식당 저장');
  await screen('내 시험 식당');
  assert.match(await evaluate("document.querySelector('.place-facts').textContent"), /거리 미상/);
  assert.doesNotMatch(await evaluate("document.querySelector('.place-facts').textContent"), /건물 좌표/);

  await go('settings');
  await screen('설정');
  await evaluate(`new Promise(acquired => {
    void navigator.locks.request('kolong-lunch-v1', () => new Promise(release => {
      window.releaseLunchLock = release;
      acquired();
    }));
  })`);
  await named('다시 보이기');
  await until(async () => assert.equal(await evaluate(
    "navigator.locks.query().then(({ pending }) => pending.some(lock => lock.name === 'kolong-lunch-v1'))"
  ), true));
  await fill('#recent-days', '0');
  await fill('#distance-origin', '서촌');
  await named('추천 조건 저장');
  await evaluate("document.querySelector('#recent-days').focus()");
  await fill('#recent-days', '');
  assert.equal((await saved()).places[lunchPlaces[1].id].hidden, true);
  assert.deepEqual((await saved()).settings, newState().settings);
  await evaluate('window.releaseLunchLock()');
  await until(async () => assert.deepEqual((await saved()).settings, { recentDays: 0, origin: '서촌' }), 4000);
  assert.equal((await saved()).places[lunchPlaces[1].id].hidden, false);
  assert.deepEqual(await evaluate("[document.querySelector('#recent-days').value, document.querySelector('#distance-origin').value]"), ['', '서촌']);
  assert.equal(await evaluate('document.activeElement.id'), 'recent-days');
  await until(async () => assert.equal(await evaluate("document.getElementById('toast').hidden"), true));
  await saveScreenshot('smoke-settings-375.png');

  // A file selected through the actual input follows the same path as the file picker.
  const selectFile = async path => {
    const { root: document } = await send('DOM.getDocument');
    const { nodeId } = await send('DOM.querySelector', { nodeId: document.nodeId, selector: '#backup-file' });
    await send('DOM.setFileInputFiles', { nodeId, files: [path] });
  };
  const baseline = await saved();
  const broken = resolve(profile, 'damaged.json');
  const replacement = resolve(profile, 'replacement.json');
  await writeFile(broken, '{invalid', 'utf8');
  await selectFile(broken);
  await until(async () => assert.match(await evaluate("document.getElementById('toast').textContent"), /읽을 수 없는/));
  assert.deepEqual(await saved(), baseline);
  await writeFile(replacement, backupText(newState()), 'utf8');
  await selectFile(replacement);
  await until(async () => assert.equal(await evaluate("!!document.getElementById('restore-confirm')"), true));
  assert.deepEqual(await saved(), baseline);
  await click('#restore-confirm');
  await until(async () => assert.deepEqual(await saved(), newState()));
  assert.deepEqual(await evaluate("[document.querySelector('#recent-days').value, document.querySelector('#distance-origin').value]"), ['5', '경복궁역']);
  assert.deepEqual(await ledger(), firstLedger);
  await checkNormalMode();

  await send('Page.navigate', { url: origin + '/?dev=0' });
  await screen('오늘 뭐 먹지');
  await checkNormalMode();

  await send('Page.navigate', { url: origin + '/?dev=1' });
  await screen('오늘 뭐 먹지');
  const devScreen = async label => {
    await until(async () => {
      assert.equal(await evaluate("document.querySelector('#lunch-dev h2')?.textContent"), '개발자 보기 (' + label + ')');
      assert.equal(await evaluate("document.querySelector('.dn-head h4')?.textContent"), '메모 · ' + label);
    });
    assert.deepEqual(await evaluate('[innerWidth, document.documentElement.scrollWidth, document.body.scrollWidth]'), [375, 375, 375]);
  };
  await devScreen('추천');
  await until(async () => assert.ok(await evaluate("document.getElementById('devnotesCss')?.sheet?.cssRules.length > 0")));
  assert.ok((await evaluate('devnotesAccess')).includes('getItem'));
  assert.match(await evaluate("document.querySelector('#lunch-dev .card').textContent"), /전체 3곳/);
  await named('300m');
  await click('#lunch-dev details summary');
  assert.match(await evaluate("document.querySelector('#lunch-dev details').textContent"), /시험 카페.*좌표 미상/s);
  assert.match(await evaluate("document.querySelector('#lunch-dev details').textContent"), /시험 정식집.*거리 초과/s);
  assert.match(await evaluate("document.querySelector('#lunch-dev .card').textContent"), /최근 방문.*1곳/s);

  await fill('.dn-new textarea', '브라우저 시험용 메모');
  await click('.dn-new button');
  const notes = () => evaluate("JSON.parse(localStorage.getItem('kolong-devnotes')).notes");
  assert.deepEqual((await notes()).map(({ app, screen }) => [app, screen]), [['점심', '추천']]);
  await click('#recommend-detail');
  await devScreen('상세');
  assert.equal(await evaluate("document.querySelector('.dn-note')"), null);
  for (const [view, label] of [['list', '목록'], ['visits', '기록'], ['settings', '설정']]) {
    await go(view);
    await devScreen(label);
  }
  await click('.dn-all input');
  assert.match(await evaluate("document.querySelector('.dn-note .dn-text').textContent"), /브라우저 시험용 메모/);
  await click('.dn-note button', '삭제');
  assert.deepEqual(await notes(), []);

  await until(async () => {
    assert.deepEqual(await call(async () => {
      const files = ['js/dev-view.js', 'js/devnotes-core.js', 'js/devnotes.js', 'css/devnotes.css'];
      return Promise.all(files.map(async path => Boolean(await caches.match(path, { cacheName: (await caches.keys()).find(k => k.startsWith('kolong-lunch-')) }))));
    }), [true, true, true, true]);
  });

  const errors = events.filter(({ method, params }) => method === 'Runtime.exceptionThrown'
    || (method === 'Log.entryAdded' && params.entry.level === 'error')
    || (method === 'Runtime.consoleAPICalled' && ['error', 'assert', 'warning'].includes(params.type)));
  assert.deepEqual(errors, [], 'browser console and page errors');
  const offsite = events.filter(({ method, params }) => method === 'Network.requestWillBeSent'
    && !params.request.url.startsWith(origin + '/') && !params.request.url.startsWith('data:')
    && !params.request.url.startsWith('https://cdn.jsdelivr.net/gh/orioncactus/pretendard@')); // the shared font
  assert.deepEqual(offsite, [], 'only local resources are requested');
});
