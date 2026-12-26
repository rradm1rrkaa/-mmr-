// Takes screenshots by a script: node tests/shot.mjs script.mjs outdir. Used to look at the game with one's own eyes.
import { launch } from './chrome.mjs';
import { serve } from './server.mjs';
import { pathToFileURL } from 'node:url';

const [, , script, out] = process.argv;
const site = await serve(), browser = await launch();
try {
  const { default: run } = await import(pathToFileURL(script));
  await run({ browser, site, out, async open(o = {}) {
    const p = await browser.page(`${site.url}?test=1${o.query || ''}`, o);
    await p.until(() => window.mmr?.app.ready, 15000).catch(e => { console.log('ERRORS', p.errors, p.logs); throw e; });
    p.snap = async name => { await p.eval(() => { mmr.draw(); }); await p.shot(`${out}/${name}`); if (p.errors.length) {
      console.log('ERRORS', p.errors.splice(0)); } };
    return p;
  } });
} finally { await browser.close(); site.server.close(); }
