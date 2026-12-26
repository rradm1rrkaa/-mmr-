// All automated tests in one command: node tests/run.mjs [filter]
import { readdirSync } from 'node:fs';
import { launch } from './chrome.mjs';
import { serve } from './server.mjs';

const only = process.argv[2] || '', began = Date.now();
const site = await serve(), browser = await launch();
const dir = new URL('./cases/', import.meta.url), results = [];
const cases = [];
for (const f of readdirSync(dir).sort()) {
  const m = await import(new URL(f, dir));
  for (const [name, fn] of Object.entries(m.default)) if (`${f} ${name}`.includes(only)) cases.push({ file: f.replace('.mjs', ''), name,
    fn });
}
/** A fresh page with the test switch: time stands still until the test turns it. */
async function open(o = {}) {
  const p = await browser.page(`${site.url}?test=1${o.fresh === false ? '' : '&fresh=1'}${o.query || ''}`, o);
  await p.until(() => window.mmr?.app.ready, 20000);
  await p.eval(() => { mmr.talk.auto = () => 0; mmr.seed(7); });
  return p;
}
const check = (ok, text) => { if (!ok) throw new Error(text); };
async function worker() {
  for (;;) {
    const c = cases.shift();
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
    } catch (e) { error = e; }
    for (const p of pages) await p.close().catch(() => {});
    results.push({ ...c, error, notes });
    console.log(`${error ? '✗' : '✓'} ${c.file}: ${c.name} (${((Date.now() - t) / 1000).toFixed(1)} ` +
      `с)${notes.length ? `\n    ${notes.join('\n    ')}` : ''}${error ? `\n    ${error.message}` : ''}`);
  }
}
await Promise.all(Array.from({ length: Math.min(4, cases.length) }, worker));
await browser.close();
site.server.close();
const failed = results.filter(r => r.error).length;
console.log(`\n${failed ? 'ЕСТЬ ОШИБКИ' : 'ВСЁ ЗЕЛЁНОЕ'}: ${results.length - failed} из ${results.length}, ` +
  `${((Date.now() - began) / 1000).toFixed(1)} с`);
process.exit(failed ? 1 : 0);
