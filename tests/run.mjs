// Automated tests in one command.
//   node tests/run.mjs          the quick set, under a minute
//   node tests/run.mjs all      everything, about five minutes
//   node tests/run.mjs 03-story only the cases whose name contains the text; several through a comma
import { readdirSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { launch } from './chrome.mjs';
import { serve } from './server.mjs';

const word = process.argv[2] || '', only = word === 'all' ? '' : word, began = Date.now();
const site = await serve(), browser = await launch();
const dir = new URL('./cases/', import.meta.url), results = [];
const cases = [], SLOW = ['05-house', '06-monkey', '07-reach', '09-claw', '10-net', '11-devices', '12-economy', '13-sound', '14-arms',
  '15-walk', '16-body', '17-review', '18-wishes', '19-gym'];
for (const f of readdirSync(dir).sort()) {
  if (!word && SLOW.some(q => f.startsWith(q))) continue;
  const m = await import(new URL(f, dir));
  for (const [name, fn] of Object.entries(m.default)) if (only.split(',').some(q => `${f} ${name}`.includes(q))) cases.push({
    file: f.replace('.mjs', ''), name,
    fn });
}
const HEAVY = ['15-walk', '10-net', '06-monkey', '02-runner', '04-bosses', '12-economy', '11-devices', '03-story'];
cases.sort((a, b) => (HEAVY.indexOf(a.file) + 1 || 99) - (HEAVY.indexOf(b.file) + 1 || 99));
if (!cases.length) { console.log(`Нет тестов с названием «${word}»`); await browser.close(); process.exit(1); }
/** Drawing with a broken number shows nothing and throws nothing, so the tests listen for it. */
const guard = () => {
  const P = CanvasRenderingContext2D.prototype;
  window.nans = [];
  for (const name of ['drawImage', 'fillRect', 'fillText', 'translate', 'rotate', 'scale', 'arc', 'moveTo', 'lineTo']) {
    const old = P[name];
    P[name] = function draw(...a) {
      for (let i = 0; i < a.length; i++) if (a[i] === undefined || Number.isNaN(a[i])) { if (nans.length < 4) nans.push(`${name}: ` +
        new Error().stack.split('\n').slice(2, 4).map(s => s.replace(/.*\/js\//, '').trim()).join(' < ')); break; }
      return old.apply(this, a);
    };
  }
};
/** A fresh page with the test switch: time stands still until the test turns it. */
async function open(o = {}) {
  const p = await browser.page(`${site.url}?test=1${o.fresh === false ? '' : '&fresh=1'}${o.title ? '' : '&quick=1'}${o.query || ''}`, o);
  await p.until(() => window.mmr?.app.ready, 60000);
  await p.eval(() => { mmr.talk.auto = () => 0; mmr.seed(7); });
  // With a real id the sign-in window would call Google, and Google does not know the address of a test.
  await p.eval(async () => { (await import('./js/core/account.js')).keys.google = ''; });
  await p.eval(guard);
  return p;
}
const check = (ok, text) => { if (!ok) throw new Error(text); };
const CALM = ['10-net', '13-sound'], quiet = c => CALM.includes(c.file) || c.name.includes('в реальном времени'),
  calm = cases.filter(quiet), busy = cases.filter(c => !quiet(c));
async function worker(list) {
  for (;;) {
    const c = list.shift();
    if (!c) return;
    const t = Date.now(), pages = [], notes = [], context = await browser.context();
    const api = { site, browser, check, note: s => notes.push(s), async open(o) { const p = await open({ context, ...o }); pages.push(p);
      return p; },
      async page(url, o) { const p = await browser.page(url, { context, ...o }); pages.push(p); return p; } };
    let error = null;
    try {
      await c.fn(api);
      const errs = pages.flatMap(p => (p.allowErrors ? [] : p.errors));
      if (errs.length) throw new Error(`Ошибки в консоли: ${errs.slice(0, 3).join(' | ')}`);
      for (const p of pages) { const bad = await p.eval(() => window.nans || []).catch(() => []);
        if (bad.length) throw new Error(`Рисование с пустой координатой: ${bad.join(' | ')}`); }
    } catch (e) { error = e; }
    for (const p of pages) await p.close().catch(() => {});
    results.push({ ...c, error, notes });
    console.log(`${error ? '✗' : '✓'} ${c.file}: ${c.name} (${((Date.now() - t) / 1000).toFixed(1)} ` +
      `с)${notes.length ? `\n    ${notes.join('\n    ')}` : ''}${error ? `\n    ${error.message}` : ''}`);
  }
}
const crew = (list, n) => Promise.all(Array.from({ length: Math.min(n, list.length) }, () => worker(list)));
// JOBS=3 leaves room for another run beside this one.
const jobs = Number(process.env.JOBS) || Math.max(4, availableParallelism() + 1);
await crew(busy, jobs);
// These two live in real time, so they go after the others, two at a time.
await crew(calm, Math.min(2, jobs));
await browser.close();
site.server.close();
const failed = results.filter(r => r.error).length;
console.log(`\n${failed ? 'ЕСТЬ ОШИБКИ' : 'ВСЁ ЗЕЛЁНОЕ'}: ${results.length - failed} из ${results.length}, ` +
  `${((Date.now() - began) / 1000).toFixed(1)} с`);
process.exit(failed ? 1 : 0);
