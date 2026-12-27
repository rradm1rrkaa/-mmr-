// A tiny driver for the installed Chrome or Edge over the DevTools protocol, no npm packages.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const PLACES = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome', '/usr/bin/chromium',
  '/opt/pw-browsers/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'];
const sleep = ms => new Promise(ok => setTimeout(ok, ms));

export async function launch({ headless = true, args = [] } = {}) {
  const exe = PLACES.find(p => p && existsSync(p));
  if (!exe) throw new Error('Не найден Chrome или Edge: укажи путь в переменной CHROME');
  const dir = mkdtempSync(join(tmpdir(), 'mmr-chrome-'));
  const proc = spawn(exe, [headless ? '--headless=new' : '--start-maximized', '--remote-debugging-port=0', `--user-data-dir=${dir}`,
    '--no-first-run',
    '--no-default-browser-check', '--disable-extensions', '--mute-audio', '--autoplay-policy=no-user-gesture-required',
      '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--disable-features=WebRtcHideLocalIpsWithMdns',
      // Chrome refuses to start its sandbox for root: that is how containers in the cloud work.
      ...(process.getuid?.() === 0 ? ['--no-sandbox'] : []), ...args, 'about:blank'],
  { stdio: 'ignore' });
  const file = join(dir, 'DevToolsActivePort');
  for (let i = 0; i < 100 && !existsSync(file); i++) await sleep(100);
  await sleep(100);
  const [port, path] = readFileSync(file, 'utf8').split('\n');
  const ws = new WebSocket(`ws://127.0.0.1:${port}${path}`);
  await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; });
  let id = 0;
  const wait = new Map(), pages = new Map();
  ws.onmessage = ({ data }) => {
    const m = JSON.parse(data);
    if (m.id) { const w = wait.get(m.id); wait.delete(m.id); if (m.error) w?.no(new Error(m.error.message)); else w?.ok(m.result);
      } else pages.get(m.sessionId)?.event(m);
  };
  const send = (method, params = {}, sessionId) => new Promise((ok, no) => {
    wait.set(++id, { ok, no });
    ws.send(JSON.stringify({ id, method, params, sessionId }));
  });
  const browser = {
    send,
    /** Pages of one context share localStorage; different contexts do not see each other. */
    async context() { return (await send('Target.createBrowserContext')).browserContextId; },
    async page(url, { w = 1280, h = 720, dpr = 1, touch = false, context } = {}) {
      const { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId: context });
      const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
      const p = new Page((m, a) => send(m, a, sessionId), targetId, send);
      pages.set(sessionId, p);
      await Promise.all(['Page.enable', 'Runtime.enable', 'Log.enable', 'Network.enable'].map(m => p.send(m)));
      await p.send('Network.setCacheDisabled', { cacheDisabled: true });
      await p.size(w, h, dpr, touch);
      if (url) await p.go(url);
      return p;
    },
    async close() {
      try { await Promise.race([send('Browser.close'), sleep(1500)]); } catch { /* already gone */ }
      ws.close();
      await sleep(250);
      proc.kill();
      await sleep(150);
      try { rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch {
        /* Windows keeps the profile busy for a moment */ }
    },
  };
  return browser;
}

const CODES = { Space: [' ', 32], Enter: ['Enter', 13], Escape: ['Escape', 27], Tab: ['Tab', 9], ShiftLeft: ['Shift', 16],
  ControlLeft: ['Control', 17], F2: ['F2', 113],
  ArrowLeft: ['ArrowLeft', 37], ArrowRight: ['ArrowRight', 39], ArrowUp: ['ArrowUp', 38], ArrowDown: ['ArrowDown', 40] };

class Page {
  constructor(send, target, root) { Object.assign(this, { send, target, root, errors: [], logs: [], requests: [] }); }
  event({ method, params }) {
    if (method === 'Runtime.exceptionThrown') this.errors.push(params.exceptionDetails.exception?.description
      || params.exceptionDetails.text);
    if (method === 'Runtime.consoleAPICalled') {
      const text = params.args.map(a => a.value ?? a.description ?? '').join(' ');
      this.logs.push(text);
      if (params.type === 'error') this.errors.push(text);
    }
    // A sound card that gives up under a dozen browsers is the machine's trouble; 13-sound checks that the game survives it.
    if (method === 'Log.entryAdded' && /error from the audio device/.test(params.entry.text)) return;
    if (method === 'Log.entryAdded' && params.entry.level === 'error') this.errors.push(`${params.entry.text} ${params.entry.url || ''}`);
    if (method === 'Page.loadEventFired') this.loaded?.();
  }
  async go(url) {
    const done = new Promise(ok => { this.loaded = ok; });
    await this.send('Page.navigate', { url });
    await Promise.race([done, sleep(20000)]);
  }
  async size(w, h, dpr = 1, touch = false) {
    this.dpr = dpr;
    await this.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: dpr, mobile: touch });
    await this.send('Emulation.setTouchEmulationEnabled', { enabled: touch, maxTouchPoints: 5 });
  }
  /** Run a function in the page; promises are awaited, the result comes back as JSON. */
  async eval(fn, ...args) {
    const expression = typeof fn === 'string' ? fn : `(${fn})(${args.map(a => JSON.stringify(a)).join(',')})`;
    const r = await this.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  }
  async until(fn, ms = 10000, ...args) {
    const end = Date.now() + ms;
    for (;;) {
      const v = await this.eval(fn, ...args);
      if (v) return v;
      if (Date.now() > end) throw new Error(`Не дождались: ${String(fn).slice(0, 120)}`);
      await sleep(50);
    }
  }
  async shot(file) {
    const { data } = await this.send('Page.captureScreenshot', { format: file.endsWith('.jpg') ? 'jpeg' : 'png',
      ...(file.endsWith('.jpg') ? { quality: 86 } : {}) });
    writeFileSync(file, Buffer.from(data, 'base64'));
    return file;
  }
  async key(code, ms = 30) { await this.keyDown(code); await sleep(ms); await this.keyUp(code); }
  keyEvent(type, code) {
    const [key, vk] = CODES[code] || [code.replace(/Key|Digit/, '').toLowerCase(), code.charCodeAt(code.length - 1)];
    if (code === 'ControlLeft') this.ctrl = type === 'keyDown' ? 2 : 0;
    return this.send('Input.dispatchKeyEvent', { type, code, key, windowsVirtualKeyCode: vk, modifiers: this.ctrl || 0,
      ...(type === 'keyDown'
      && key.length === 1 && !this.ctrl ? { text: key } : {}) });
  }
  keyDown(code) { return this.keyEvent('keyDown', code); }
  keyUp(code) { return this.keyEvent('keyUp', code); }
  mouse(type, x, y, button = 'left') { return this.send('Input.dispatchMouseEvent', { type, x, y, button, clickCount: 1,
    buttons: type === 'mouseReleased' ? 0 : 1 }); }
  async click(x, y) { await this.mouse('mouseMoved', x, y); await this.mouse('mousePressed', x, y); await sleep(30);
    await this.mouse('mouseReleased', x, y); }
  touch(type, points) { return this.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y], id) => ({ x, y, id })) }); }
  close() { return this.root('Target.closeTarget', { targetId: this.target }); }
}
export { sleep };
