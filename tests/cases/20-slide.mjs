/** Sliding on Ctrl: what the key does in the game, what it must not do to the browser, and how it works on every device. */
const field = async (open, o = {}) => {
  const p = await open(o);
  await p.eval(async () => {
    await mmr.goto('story', { fresh: true });
    Object.assign(mmr.save().story.flags, { woke: 1, note: 1, sawDed: 1, tik: 1 });
    mmr.story.go('forest', 'west', true);
    const w = mmr.story.world;
    w.foes = []; w.zones = [];
    w.me.x = 1500; w.me.y = w.level.groundAt(1500) - 1;
    mmr.step(10);
  });
  return p;
};
export default {
  async 'скольжение быстрее бега, низкое, заканчивается само и отдаёт разгон прыжку'({ open, check, note }) {
    const p = await field(open);
    const r = await p.eval(() => {
      const w = mmr.story.world, h = w.me, i = mmr.input, out = { run: h.speed, best: 0, low: 99 };
      i.set('right', true); mmr.step(30);
      const x0 = h.x; i.tap('slide');
      for (let t = 0; t < 36; t++) { mmr.step(1); out.best = Math.max(out.best, h.vx); out.low = Math.min(out.low, h.h); }
      out.far = h.x - x0; mmr.step(8); out.after = [h.slideT, h.crouch, h.h]; out.count = mmr.save().stats.slides;
      mmr.step(40); i.tap('slide'); mmr.step(4); const v = h.vx; i.tap('jump'); i.set('jump', true); mmr.step(2);
      out.leap = [h.onGround, h.vx, v, h.slideT];
      i.clear(); mmr.step(90);
      // Standing still the key only crouches, held after a slide it keeps the hero low.
      i.set('slide', true); mmr.step(3); out.still = [h.crouch, h.slideT, Math.abs(h.vx) < 5]; i.set('slide', false); mmr.step(3);
      out.up = h.crouch;
      i.set('right', true); mmr.step(30); i.set('slide', true); mmr.step(60); out.hold = [h.crouch, h.slideT]; i.clear();
      return out;
    });
    check(r.best > r.run * 1.5, `скорость ${r.best.toFixed(0)} против бега ${r.run.toFixed(0)}`);
    check(r.low === 42, `рост в скольжении ${r.low}`);
    check(r.far > r.run * 0.62, `проехал ${r.far.toFixed(0)}`);
    check(r.after[0] === 0 && !r.after[1] && r.after[2] === 60, `после скольжения: ${r.after}`);
    check(r.count === 1, `в книжке посчитано ${r.count}`);
    check(!r.leap[0] && r.leap[1] > r.run * 1.3 && r.leap[3] === 0, `прыжок из скольжения: ${r.leap}`);
    check(r.still[0] && r.still[1] === 0 && r.still[2] && !r.up, `стоя: ${r.still}, ${r.up}`);
    check(r.hold[0] && r.hold[1] === 0, `удержание: ${r.hold}`);
    note(`бег ${r.run.toFixed(0)}, скольжение до ${r.best.toFixed(0)}, путь ${r.far.toFixed(0)} за 0,6 с`);
  },
  async 'скольжение сбивает врага с ног, снаряд пролетает над головой, шкаф и лестница ему не мешают'({ open, check }) {
    const p = await field(open);
    const r = await p.eval(() => {
      const w = mmr.story.world, h = w.me, i = mmr.input, out = {};
      const f = w.spawn('penguin', h.x + 150, h.y, {}), hp = h.hp;
      f.go('crouch'); f.t = 0;
      i.set('right', true); mmr.step(12); i.tap('slide');
      for (let t = 0; t < 40 && f.hp === f.max; t++) mmr.step(1);
      out.foe = [f.hp < f.max, f.stun > 0, h.hp === hp];
      i.clear(); w.foes = []; mmr.step(60);
      const shot = y => { const before = h.hp; h.inv = 0; w.shot({ kind: 'foesnow', team: 'foe', x: h.x + 140, y: h.y - y, vx: -260, vy: 0,
        g: 0, r: 6, dmg: 5, life: 2, name: 'Проба' }); for (let t = 0; t < 40; t++) mmr.step(1); return before - h.hp; };
      out.stand = shot(52);
      i.set('right', true); mmr.step(20); i.tap('slide'); mmr.step(1); out.slide = shot(52); i.clear();
      return out;
    });
    check(r.foe.every(Boolean), `враг: ${r.foe}`);
    check(r.stand > 0 && r.slide === 0, `снаряд на уровне головы: стоя −${r.stand}, в скольжении −${r.slide}`);
  },
  async 'Ctrl в игре не зовёт браузер, в окнах остаётся его клавишей, а Ctrl+W сначала спрашивает'({ open, check }) {
    const p = await field(open);
    const r = await p.eval(() => {
      const h = mmr.story.world.me, out = {}, press = (code, o = {}) => !dispatchEvent(new KeyboardEvent('keydown', { code,
        cancelable: true,
        bubbles: true, ctrlKey: true, ...o })), up = code => dispatchEvent(new KeyboardEvent('keyup', { code }));
      const ask = () => { const e = new Event('beforeunload', { cancelable: true }); dispatchEvent(e); return e.defaultPrevented; };
      out.free = ask();
      press('KeyD', { ctrlKey: false }); mmr.step(25); press('ControlLeft'); mmr.step(3); out.slide = h.slideT > 0; out.ask = ask();
      up('KeyD'); mmr.step(2); out.keys = ['KeyD', 'KeyS', 'KeyR', 'KeyE', 'KeyF', 'KeyG'].map(k => press(k));
      out.move = mmr.input.down('right'); out.other = ['KeyL', 'F5', 'KeyB'].map(k => press(k)); out.mac = press('KeyD', { ctrlKey: false,
        metaKey: true }); up('ControlLeft'); mmr.step(1); out.after = ask();
      mmr.input.clear(); mmr.input.tap('pause'); mmr.step(2); out.menu = [mmr.ui.open, ...['KeyD', 'KeyS', 'KeyR'].map(k => press(k))];
      return out;
    });
    check(r.slide, 'Ctrl на бегу не начал скольжение');
    check(r.keys.every(Boolean) && r.move, `браузер перехватил клавиши игры: ${r.keys}`);
    check(!r.other.some(Boolean) && !r.mac, `игра забрала чужие сочетания: ${r.other}, ${r.mac}`);
    check(!r.free && r.ask && !r.after, `вопрос перед закрытием: ${[r.free, r.ask, r.after]}`);
    check(r.menu[0] && !r.menu.slice(1).some(Boolean), `в меню: ${r.menu}`);
  },
  async 'настоящие клавиши в реальном времени: D, потом Ctrl, потом D при зажатом Ctrl, прыжок из скольжения'({ page, site, check, note }) {
    const p = await page(`${site.url}?show=1&fresh=1&quick=1`, {}), nap = ms => new Promise(ok => setTimeout(ok, ms));
    await p.until(() => window.mmr?.app.ready, 20000);
    await p.eval(async () => {
      await mmr.goto('story', { fresh: true }); Object.assign(mmr.save().story.flags, { woke: 1, note: 1, sawDed: 1, tik: 1 });
      mmr.story.go('forest', 'west', true); const w = mmr.story.world; w.foes = []; w.zones = []; w.me.x = 1500; w.me.y = w.level
        .groundAt(1500) - 1; window.low = 0; window.air = 0;
      mmr.app.before.push(() => { const h = mmr.story.world.me; if (h.slideT > 0) low = Math.max(low, h.vx);
        if (!h.onGround) air = Math.max(air,
        h.vx); });
    });
    const me = () => p.eval(() => { const h = mmr.story.world.me; return { x: h.x, slide: h.slideT, run: h.speed, right: mmr.input.down(
      'right') }; });
    await p.keyDown('KeyD'); await nap(500); await p.keyDown('ControlLeft');
    const seen = await p.until(() => mmr.story.world.me.slideT > 0, 3000); await p.keyUp('KeyD'); await nap(60);
    await p.keyDown('KeyD'); await nap(200); const held = await me(); await p.keyUp('ControlLeft'); await nap(900);
    await p.keyDown('ControlLeft'); await p.until(() => mmr.story.world.me.slideT > 0, 3000); await p.key('Space', 120); await nap(300);
    await p.keyUp('ControlLeft'); await p.keyUp('KeyD'); await nap(200);
    const end = await me(), fast = await p.eval(() => [low, air]);
    check(seen && held.right, `при зажатом Ctrl клавиша D не слышна: ${JSON.stringify(held)}`);
    check(fast[0] > held.run * 1.4 && fast[1] > held.run * 1.15, `скольжение ${fast[0].toFixed(0)}, прыжок ${fast[1].toFixed(0)}, бег ${
      held.run.toFixed(0)}`);
    check(!end.right && end.x > 1800, `герой не остановился или не доехал: ${JSON.stringify(end)}`);
    note(`бег ${held.run.toFixed(0)}, скольжение ${fast[0].toFixed(0)}, прыжок из него ${fast[1].toFixed(0)}`);
  },
  async 'скольжение в раннере, на геймпаде и на телефоне, а друзья его видят'({ open, check }) {
    const p = await open(), out = {};
    out.run = await p.eval(async () => {
      await mmr.goto('runner'); const r = mmr.app.scenes.runner, h = r.world.me; mmr.step(40); r.world.foes = [];
      const v = h.vx; mmr.input.tap('slide'); mmr.step(5); const a = [h.crouch, h.sliding, h.vx >= v - 1, h.h]; mmr.step(60);
      return [...a, h.crouch];
    });
    check(out.run[0] && out.run[1] && out.run[2] && out.run[3] === 42 && !out.run[4], `раннер: ${out.run}`);
    const q = await field(open);
    out.pad = await q.eval(() => {
      const pad = { connected: true, mapping: 'standard', axes: [1, 0, 0, 0], buttons: Array.from({ length: 16 }, () => ({
        pressed: false })) }, h = mmr.story.world.me;
      navigator.getGamepads = () => [pad]; mmr.step(25); pad.buttons[1].pressed = true; mmr.step(2);
      return h.slideT > 0;
    });
    check(out.pad, 'кнопка B не скользит');
    const t = await field(open, { w: 844, h: 390, dpr: 2, touch: true });
    const at = await t.eval(() => { mmr.input.device = 'touch'; mmr.step(2); const r = document.querySelector('.tb.slide')
      .getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
    await t.touch('touchStart', [[120, 280]]); await t.touch('touchMove', [[180, 280]]); await t.eval(() => mmr.step(25));
    await t.touch('touchStart', [[180, 280], at]); await t.eval(() => mmr.step(2));
    const button = await t.eval(() => mmr.story.world.me.slideT > 0);
    await t.touch('touchEnd', []); await t.eval(() => mmr.step(70));
    await t.touch('touchStart', [[120, 280]]); await t.touch('touchMove', [[180, 280]]); await t.eval(() => mmr.step(25));
    // The browser hands over moves of a finger once per frame.
    await t.touch('touchMove', [[172, 325]]); await new Promise(ok => setTimeout(ok, 80)); await t.eval(() => mmr.step(3));
    const stick = await t.eval(() => [mmr.story.world.me.slideT > 0, mmr.input.stick.x, mmr.input.stick.y]);
    check(button, 'кнопка «Скользи» не работает');
    check(stick[0], `стик вниз на бегу не скользит: ${stick}`);
    out.friend = await p.eval(async () => {
      const A = await import('./js/modes/arena.js'), w = mmr.app.scenes.runner.world, h = w.me, f = new A.Puppet(w, 'naruto', { x: 100,
        y: 300,
        pid: 'q' });
      Object.assign(h, { crouch: true, onGround: true, vx: 330, vy: 0 }); f.accept(A.readHero(A.packHero(h))); f.update(1 / 60);
      const slide = f.sliding && f.lean() < 0; h.vx = 60; f.accept(A.readHero(A.packHero(h))); f.update(1 / 60);
      return [slide, f.slideT > 0];
    });
    check(out.friend[0] && !out.friend[1], `друг видит: ${out.friend}`);
  },
};
