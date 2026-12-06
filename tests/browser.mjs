import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

const browserPaths = [
  process.env.LUNCH_BROWSER,
  ...[process.env['ProgramFiles(x86)'], process.env.ProgramFiles, process.env.LOCALAPPDATA]
    .filter(Boolean).flatMap(root => [
      join(root, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      join(root, 'Microsoft', 'Edge', 'Application', 'msedge.exe')
    ]),
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/usr/bin/chromium', '/usr/bin/google-chrome', '/usr/bin/microsoft-edge'
];

export async function until(assertion, timeout = 25000) {
  const end = Date.now() + timeout;
  let lastError;
  do {
    try { return await assertion(); } catch (error) { lastError = error; }
    await delay(70);
  } while (Date.now() < end);
  throw lastError;
}

export async function openBrowser(t) {
  const binary = browserPaths.find(path => path && existsSync(path));
  if (!binary) throw new Error('Set LUNCH_BROWSER to an installed Chromium-based browser executable.');
  const profile = await mkdtemp(join(tmpdir(), 'kolong-lunch-browser-'));
  const child = spawn(binary, [
    '--headless=new', '--remote-debugging-port=0', '--disable-background-networking',
    '--disable-component-update', '--disable-spell-checking', '--disable-extensions',
    '--disable-sync', '--no-first-run', '--no-default-browser-check',
    '--user-data-dir=' + profile, 'about:blank'
  ], { stdio: 'ignore', windowsHide: true });
  let launchError;
  child.on('error', error => { launchError = error; });
  let socket;
  t.after(async () => {
    if (child.exitCode === null && child.signalCode === null) {
      const exited = new Promise(resolve => child.once('close', resolve));
      if (socket?.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify({ id: 0, method: 'Browser.close' }));
        await Promise.race([exited, delay(2500)]);
      }
      if (child.exitCode === null && child.signalCode === null && child.pid) {
        if (process.platform === 'win32') {
          await new Promise(resolve => {
            const stopped = spawn('taskkill.exe', ['/pid', String(child.pid), '/t', '/f'], { stdio: 'ignore', windowsHide: true });
            stopped.once('error', resolve);
            stopped.once('close', resolve);
          });
        } else {
          child.kill();
        }
        await Promise.race([exited, delay(2500)]);
      }
    }
    socket?.close();
    await rm(profile, { recursive: true, force: true, maxRetries: 12, retryDelay: 150 });
  });

  const port = await until(async () => {
    if (launchError) throw launchError;
    if (child.exitCode !== null) throw new Error('Browser exited during startup: ' + child.exitCode);
    const address = await readFile(join(profile, 'DevToolsActivePort'), 'utf8');
    return address.split(/\r?\n/)[0];
  }, 25000);
  const pages = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json();
  const page = pages.find(target => target.type === 'page');
  socket = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, { once: true });
    socket.addEventListener('error', reject, { once: true });
  });
  let counter = 0;
  const pending = new Map();
  const events = [];
  socket.addEventListener('message', message => {
    const payload = JSON.parse(message.data);
    if (payload.method) { events.push(payload); return; }
    const call = pending.get(payload.id);
    if (!call) return;
    pending.delete(payload.id);
    if (payload.error) call.reject(new Error(payload.error.message));
    else call.resolve(payload.result);
  });
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++counter;
    const timeout = setTimeout(() => { pending.delete(id); reject(new Error('CDP timed out: ' + method)); }, 25000);
    pending.set(id, {
      resolve: value => { clearTimeout(timeout); resolve(value); },
      reject: error => { clearTimeout(timeout); reject(error); }
    });
    socket.send(JSON.stringify({ id, method, params }));
  });
  const evaluate = async expression => {
    const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw new Error('Browser evaluation failed: ' + (result.exceptionDetails.exception?.description ?? result.exceptionDetails.text));
    return result.result.value;
  };
  const call = (fn, ...args) => evaluate('(' + fn.toString() + ')(...' + JSON.stringify(args) + ')');
  const click = async (selector, label) => {
    const { x, y } = await call((selector, label) => {
      const node = [...document.querySelectorAll(selector)]
        .find(item => !item.disabled && item.getClientRects().length && (!label || item.textContent.trim() === label));
      if (!node) throw new Error('Control missing: ' + selector);
      node.scrollIntoView({ block: 'center' });
      const rect = node.getBoundingClientRect();
      const x = rect.x + rect.width / 2;
      const y = rect.y + rect.height / 2;
      const hit = document.elementFromPoint(x, y);
      if (!node.contains(hit)) throw new Error('Control covered: ' + selector + ' by ' + (hit?.id || hit?.tagName));
      return { x, y };
    }, selector, label ?? null);
    await send('Input.dispatchMouseEvent', { type: 'mousePressed', button: 'left', x, y, clickCount: 1 });
    await send('Input.dispatchMouseEvent', { type: 'mouseReleased', button: 'left', x, y, clickCount: 1 });
  };
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Log.enable');
  await send('Network.enable');
  await send('Network.setBypassServiceWorker', { bypass: true });
  await send('Emulation.setDeviceMetricsOverride', {
    width: 375, height: 820, deviceScaleFactor: 1, mobile: true, screenWidth: 375, screenHeight: 820
  });
  await send('Page.addScriptToEvaluateOnNewDocument', { source: 'Math.random = () => 0;' });
  return { send, evaluate, call, click, events, profile };
}
