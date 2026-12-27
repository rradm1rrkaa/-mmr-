// The three-minute show from docs/ЗАЩИТА.md played by real keys and clicks in real time: node tests/show.mjs [times] [folder for pictures]
import { launch, sleep } from './chrome.mjs';
import { serve } from './server.mjs';

const times = Number(process.argv[2]) || 1, out = process.argv[3];
const site = await serve(), browser = await launch({ args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11',
  '--window-size=1920,1080'] });
let failed = 0;
for (let n = 1; n <= times; n++) {
  const began = Date.now(), context = await browser.context(), p = await browser.page(`${site.url}?show=1&fresh=1`, { w: 1920, h: 1080,
    context }), log = [];
  const at = () => ((Date.now() - began) / 1000).toFixed(0).padStart(3), step = async name => { log.push(`${at()} с  ${name}`);
    if (out) await p.shot(`${out}/show${log.length}.jpg`); };
  const click = async text => { const c = await p.until(t => {
    const b = [...document.querySelectorAll('button')].find(q => q.offsetParent && q.textContent.trim().startsWith(t));
    if (!b) return null; const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, 9000, text);
    await p.click(...c); };
  const me = () => p.eval(() => { const h = (mmr.app.scene.world || {}).me; return h ? [h.x, h.y, h.vx] : [0, 0, 0]; });
  /** Holds a direction until the hero reaches x, jumping when something stops him. */
  const walk = async (x, limit = 14000) => { const end = Date.now() + limit, key = (await me())[0] < x ? 'KeyD' : 'KeyA';
    await p.keyDown(key); for (;;) { const [hx, , v] = await me(); if (key === 'KeyD' ? hx >= x : hx <= x) break;
    if (Math.abs(v) < 12) await p.key('Space', 160); if (Date.now() > end) { await p.keyUp(key);
    throw new Error(`не дошёл до ${x}, стоит на ${Math.round(hx)}`); } await sleep(25); } await p.keyUp(key); await sleep(160);
    // On a busy computer the key comes up late and the hero rolls past the door: step back to it, as a person would.
    for (let i = 0; i < 12; i++) { const d = x - (await me())[0]; if (Math.abs(d) < 20) break; await p.key(d > 0 ? 'KeyD' : 'KeyA', 45);
      await sleep(140); } };
  const talkOut = async (answers = []) => { for (let i = 0; i < 60; i++) { const s = await p.eval(() => ({ busy: mmr.talk.busy
    || !!document.querySelector('.screen:not(.thought)'),
      opts: [...document.querySelectorAll('.talk .opts button')].map(b => b.textContent) }));
    if (!s.busy) return; if (s.opts.length) { const want = answers.find(a => s.opts.some(o => o.includes(a)));
    await click(s.opts.find(o => want && o.includes(want)) || s.opts[0]); } else await p.key('KeyE'); await sleep(170);
    } throw new Error('разговор не кончается'); };
  try {
    await p.until(() => window.mmr?.app.ready, 20000);
    await p.eval(() => { window.frames = []; let was = performance.now(); const f = t => { frames.push(t - was); was = t;
      requestAnimationFrame(f); }; requestAnimationFrame(f); });
    const fps = async name => { const r = await p.eval(() => { const f = frames.splice(0).slice(5).sort((a, b) => a - b);
      return f.length ? [1000 / (f.reduce((a, b) => a + b, 0) / f.length), f[Math.floor(f.length * 0.95)]] : [0, 0]; });
      log.push(`       ${name}: ${r[0].toFixed(0)} кадров в секунду, 95% кадров не дольше ${r[1].toFixed(1)} мс`); return r; };
    await sleep(2500); await step('титул'); await fps('титул');
    await click('История'); await p.until(() => mmr.app.name === 'story' && !!mmr.story.world, 9000); await sleep(1200);
    await walk(172); await p.key('KeyE'); await talkOut(); await sleep(300); await step('будильник выключен');
    await walk(838); await p.key('KeyE'); await sleep(500); await step('записка на холодильнике'); await talkOut();
    await walk(905); await p.key('KeyE'); await p.until(() => mmr.save().story.place === 'town', 5000); await sleep(3400);
      await step('сосед тащит лёд в подвал'); await sleep(1500);
    await walk(1685); await p.keyDown('KeyE'); await sleep(700); await p.keyUp('KeyE');
    await p.eval(() => { frames.length = 0; });
    const end = Date.now() + 12000;
    while (Date.now() < end) { const f = await p.eval(() => { const w = mmr.story.world,
      q = w.foes.filter(t => Math.abs(t.x - w.me.x) < 380)[0]; return q ? [(q.x - w.cam.x) * mmr.view.S * innerWidth / mmr.view.W,
      (q.y - q.h / 2 - w.cam.y) * mmr.view.S * innerWidth / mmr.view.W] : null; }); if (!f) break; await p.mouse('mouseMoved', ...f);
      await p.mouse('mousePressed', ...f); await sleep(90); await p.mouse('mouseReleased', ...f); }
    await step('первый враг побеждён'); await walk(2550); await fps('город и бой');
    await p.key('KeyE'); await sleep(1500); await step('разговор с часовщиком'); await talkOut(['Полседьмого', 'Где искать', 'Кто их',
      'Всё понятно', 'Мандариномёт']);
    if (!await p.eval(() => mmr.save().story.flags.tik && mmr.story.world.me.slots[1])) throw new Error('часовщик не дал оружие');
    await p.key('Escape'); await sleep(300); await click('В меню'); await p.until(() => mmr.app.name === 'title', 6000); await sleep(700);
    await click('Классический раннер'); await p.until(() => mmr.app.name === 'runner', 6000); await sleep(600); await p.eval(() => {
      frames.length = 0; });
    const race = Date.now();
    while (Date.now() - race < 32000) { const s = await p.eval(async () => { const r = mmr.app.scenes.runner; if (r.over) return {
      over: 1, m: r.metres }; mmr.bots ||= (await import('./js/game/bots.js')).bots; const c = mmr.bots.runner(r); return { jump: c.jump,
      low: c.down, m: r.metres }; }); if (s.over) break; if (s.jump) await p.key('Space', 190); else if (s.low) await p.key('KeyS', 260);
      else await sleep(16); }
    await step(`раннер: ${await p.eval(() => Math.round(mmr.app.scenes.runner.metres))} м`); await fps('раннер');
    if (await p.eval(() => mmr.app.scenes.runner.over)) await click('В меню'); else { await p.key('Escape'); await sleep(300);
      await click('В меню'); }
    await p.until(() => mmr.app.name === 'title', 6000); await sleep(600);
    await click('Хватайка'); await p.until(() => mmr.app.name === 'claw', 6000); await sleep(700); await p.key('Space'); await sleep(200);
    const goal = await p.eval(() => { const c = mmr.app.scenes.claw; return c.toys.filter(g => g.x > 60 && g.x < 185
      && !c.toys.some(q => q !== g && q.y < g.y - 2 && Math.abs(q.x - g.x) < q.r + 12)).sort((a, b) => a.y - b.y)[0].x; });
    for (let i = 0; i < 60; i++) { const [x, v] = await p.eval(() => { const c = mmr.app.scenes.claw; return [c.x, c.vx]; }),
      d = goal - x; if (Math.abs(d) < 2.5) break; const k = d > 0 ? 'ArrowRight' : 'ArrowLeft'; await p.key(k, Math.min(900, Math.max(24,
      Math.abs(d) * 11 - Math.abs(v)))); await sleep(120); }
    await sleep(2300); await p.key('Space'); await p.until(() => mmr.app.scenes.claw.st === 'idle' || document.querySelector('.reveal'),
      16000); await sleep(1900); await step('хватайка');
    await p.eval(() => { document.querySelector('.reveal .go')?.click(); }); await sleep(300); await click('В меню');
      await p.until(() => mmr.app.name === 'title', 6000); await sleep(600);
    await click('Мультиплеер'); await sleep(500); await click('Создать комнату');
      await p.until(() => mmr.app.scenes.net.state === 'lobby', 14000); await step('комната создана'); await click('Оборона');
      await sleep(250); await click('Начать'); await p.until(() => mmr.app.scenes.net.state === 'game', 6000); await p.eval(() => {
      frames.length = 0; });
    await sleep(9000); await step('оборона ёлки'); await fps('оборона');
    if (p.errors.length) throw new Error(`ошибки в консоли: ${p.errors.slice(0, 3).join(' | ')}`);
    console.log(`Показ ${n}: без сбоев за ${at().trim()} с\n  ${log.join('\n  ')}`);
  } catch (e) { failed++; if (out) await p.shot(`${out}/show-fail.jpg`).catch(() => {});
    console.log(`Показ ${n}: СБОЙ на ${at().trim()} с: ${e.message}\n  ${log.join('\n  ')}\n  ${p.errors.slice(0, 4).join('\n  ')}`); }
  await p.close();
}
await browser.close();
site.server.close();
process.exit(failed ? 1 : 0);
