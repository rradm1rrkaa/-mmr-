// Takes assets/preview.png, the picture for links, from the game itself. Run: node tools/build-preview.mjs
import { launch, sleep } from '../tests/chrome.mjs';
import { serve } from '../tests/server.mjs';
import { fileURLToPath } from 'node:url';

const site = await serve(), browser = await launch(), p = await browser.page(`${site.url}?test=1&fresh=1`, { w: 1200, h: 630 });
await p.until(() => window.mmr?.app.ready, 20000);
await p.eval(async () => {
  const { logo } = await import('./js/ui/pics.js');
  mmr.step(120);
  document.querySelector('.title').replaceChildren();
  const im = mmr.pic(logo()), text = document.createElement('div');
  im.style.cssText = 'position:absolute;left:56px;top:150px;width:520px;height:auto';
  text.style.cssText = 'position:absolute;left:64px;top:300px;width:420px;font-size:36px;line-height:1.15;'
    + 'color:#f7fbfa;text-shadow:3px 3px 0 #15131f';
  text.textContent = 'Вечное 31 декабря. Полночь не наступает, а пингвин всё помнит.';
  document.querySelector('.title').append(im, text);
  mmr.draw();
});
await sleep(300);
await p.shot(fileURLToPath(new URL('../assets/preview.png', import.meta.url)));
await browser.close();
site.server.close();
console.log('preview.png готов');
