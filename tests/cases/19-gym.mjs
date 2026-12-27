/** The gym: fingers against iron. The rules are checked on numbers, the scenes by real keys, touches and buttons. */
const nap = ms => new Promise(ok => setTimeout(ok, ms));
const open2 = async (open, kind, o) => { const p = await open(o); await p.eval(async kind => { mmr.save().gym = { ...mmr.save().gym,
  power: 0, speed: 0, left: 3 };
  await mmr.goto('train', { kind, back: 'title' }); mmr.step(30); }, kind); return p; };
/** Presses at a steady rate until the set is over. */
const rules = { press: `(kg, power, rate, spot) => { const s = mmr.save(); s.gym.power = power; const g = new G.Press(kg, ` +
  `G.maxPress(), spot); let next = 0, t = 0;
    while (!g.over && t < 90) { t += 1 / 60; if (t >= next && g.reps < 5) { g.tap(); next += 1 / rate; } g.update(1 / 60); } return {
      reps: g.reps, crushed: g.crushed, helped: g.helped, gain: G.gain(g.score, power) }; }`,
  run: `(kmh, speed, rate) => { const s = mmr.save(); s.gym.speed = speed; const g = new G.Run(kmh, G.maxRun()); let next = 0, t = 0, ` +
    `side = 0;
    while (!g.over && t < 40) { t += 1 / 60; if (g.st === 'run' && t >= next) { g.step('lr'[side ^= 1]); next = t + 1 / rate;
      } g.update(1 / 60); } return { thrown: g.thrown, sec: Math.round(g.t), gain: G.gain(g.score, speed) }; }` };
export default {
  async 'жим: новичку 150 кг не поддаются ни при какой скорости пальцев, а после тренировок идут'({ open, check, note }) {
    const p = await open(), r = await p.eval(async r => { window.G = await import('./js/game/gym.js'); mmr.save().hero = 'teacher';
      const press = eval(r.press), run = eval(r.run);
      return { max0: G.maxPress({ power: 0 }), max10: G.maxPress({ power: 10 }), mad: press(150, 0, 30, false), half: press(30, 0, 7,
        false), slow: press(30, 0, 3, false), strong: press(120, 10, 8, false),
        saved: press(60, 0, 12, true), alone: press(60, 0, 12, false), top: press(50, 0, 9, false), punk: (mmr.save().hero = 'punk',
          G.maxPress({ power: 10 })), ok: (mmr.save().hero = 'teacher', run(8, 0, 7)), far: run(25, 0, 12),
        lazy: run(8, 0, 3), fit: run(18, 10, 9), plates: G.plates(105).join() }; }, rules);
    check(r.mad.reps === 0 && r.mad.crushed, `150 кг с нуля: ${JSON.stringify(r.mad)}`); check(r.half.reps === 5 && !r.half.crushed
      && r.half.gain > 0.1, `30 кг: ${JSON.stringify(r.half)}`);
    check(r.slow.reps === 0, `30 кг лениво: ${JSON.stringify(r.slow)}`); check(r.top.reps >= 1,
      `свой максимум: ${JSON.stringify(r.top)}`); check(r.strong.reps >= 3, `120 кг после тренировок: ${JSON.stringify(r.strong)}`);
    check(r.saved.helped && !r.saved.crushed && r.alone.crushed, 'страховка не спасает'); check(r.punk > 150,
      `предел сильного героя ${r.punk}`);
    check(!r.ok.thrown && r.ok.gain > 0.2 && r.far.thrown && r.far.sec < 6 && r.lazy.thrown && !r.fit.thrown,
      `дорожка: ${JSON.stringify([r.ok, r.far, r.lazy, r.fit])}`); check(r.plates === '25,15,2.5', r.plates);
    note(`Данила: от ${r.max0} до ${r.max10} кг, Панк до ${r.punk} кг; 25 км/ч с нуля: вылет через ${r.far.sec} с`);
  },
  async 'жим настоящим пробелом в реальном времени: вес, страховка, повторы, прирост, рекорд'({ page, site, check, note }) {
    const p = await page(`${site.url}?show=1&fresh=1&quick=1`, {}); await p.until(() => window.mmr?.app.ready, 20000);
    await p.eval(async () => { await mmr.goto('train', { kind: 'bench', back: 'title' }); });
      await p.until(() => mmr.app.name === 'train' && !document.querySelector('.deaf'), 9000); await nap(200);
    const click = async t => { const c = await p.eval(t => {
      const b = [...document.querySelectorAll('.btn')].find(q => q.textContent.includes(t)); if (!b) return null;
      const r = b.getBoundingClientRect();
      return [r.left + r.width / 2, r.top + r.height / 2]; }, t); check(c, `нет кнопки «${t}»`); await p.click(...c); };
    await click('+5'); await click('страховать'); await click('Лечь под штангу'); await nap(1100);
    const G = 'mmr.app.scenes.train', end = Date.now() + 14000;
    while (Date.now() < end && await p.eval(`(${G}.game?.reps || 0) < 3 && ${G}.st === 'play'`)) { await p.key('Space', 18);
      await nap(38); }
    const mid = await p.eval(`({ kg: ${G}.kg, reps: ${G}.game.reps, spot: ${G}.spot })`); check(mid.kg === 30 && mid.spot
      && mid.reps >= 3, JSON.stringify(mid));
    await p.until(() => mmr.app.scenes.train.st === 'result', 9000); await nap(200);
    const r = await p.eval(() => ({ text: document.querySelector('.trainbox').textContent, g: mmr.save().gym }));
      check(/× 30 кг/.test(r.text) && r.g.power > 0 && r.g.best === 30 && r.g.left === 2, JSON.stringify(r));
    note(`${mid.reps} повтора по 30 кг, сила ${r.g.power}`);
  },
  async 'дорожка: D и L по очереди, та же нога дважды сбивает, медлишь — вылетаешь, выход в зал'({ open, check, note }) {
    const p = await open(); await p.eval(async () => { await mmr.goto('story', { fresh: true }); Object.assign(mmr.save().story.flags, {
      woke: 1, note: 1, gym: 1 }); mmr.story.go('gym', 'in', true); mmr.story.world.me.x = 420; mmr.step(5);
      mmr.talk.auto = null; mmr.input.tap('use'); mmr.step(2); }); await nap(300); await p.eval(() => mmr.step(30));
    check(await p.eval(() => mmr.app.name === 'train' && mmr.app.scenes.train.kind === 'run'), 'дорожка не открылась');
    await p.eval(() => { const s = mmr.app.scenes.train; s.kmh = 7; s.start(); mmr.step(182); });
    for (let i = 0; i < 24; i++) { await p.key(i % 2 ? 'KeyL' : 'KeyD', 1); await p.eval(() => mmr.step(8)); }
    const a = await p.eval(() => { const g = mmr.app.scenes.train.game; return { steps: g.steps, pos: g.pos, belt: g.belt }; });
      check(a.steps === 24 && a.pos > 0.5 && a.belt > 6, JSON.stringify(a));
    await p.key('KeyL', 1); check(await p.eval(() => mmr.app.scenes.train.game.trip > 0), 'та же нога дважды не сбивает');
    const b = await p.eval(() => { const s = mmr.app.scenes.train; for (let i = 0; i < 1500 && s.st !== 'result'; i++) mmr.step(1);
      mmr.draw(); return { st: s.st, thrown: s.game.thrown, down: s.body?.down, text: document.querySelector('.trainbox').textContent }; });
    check(b.st === 'result' && b.thrown && b.down && /Вылет/.test(b.text), JSON.stringify(b)); await p.eval(() => { mmr.step(80);
      mmr.app.scenes.train.exit(); }); await nap(250);
    const c = await p.eval(() => { mmr.step(5); return [mmr.app.name, mmr.save().story.place, Math.abs(mmr.story.world.me.x - 420)]; });
      check(c[0] === 'story' && c[1] === 'gym' && c[2] < 5, `вышел: ${c}`);
    const d = await p.eval(async () => { const hud = !document.querySelector('#hud, .hud')?.hidden, s = mmr.app.scenes.train;
      await mmr.goto('train', { kind: 'run', back: 'title' }); s.start(); mmr.step(40); s.stop();
      const early = s.st; s.start(); mmr.step(260); s.stop(); mmr.step(3); return { hud, early,
        title: document.querySelector('.trainbox h2').textContent }; });
    check(d.hud && d.early === 'setup' && d.title === 'Сошёл сам', `остановка: ${JSON.stringify(d)}`);
    note(`24 шага клавишами, лента ${a.belt.toFixed(0)} км/ч`);
  },
  async 'телефон и геймпад: две половины экрана, большая кнопка, LB и RB'({ open, check }) {
    const p = await open2(open, 'run', { w: 844, h: 390, touch: true, mobile: true, dpr: 2 });
    await p.eval(() => { const s = mmr.app.scenes.train; s.kmh = 6; s.start(); mmr.step(182); });
    for (let i = 0; i < 12; i++) { const x = i % 2 ? 700 : 140; await p.touch('touchStart', [[x, 320]]); await p.touch('touchEnd', []);
      await p.eval(() => mmr.step(8)); }
    check(await p.eval(() => mmr.app.scenes.train.game.steps) >= 11, 'касания не считаются шагами');
    const pad = await p.eval(async () => { const s = mmr.app.scenes.train; mmr.input.device = 'pad'; const was = s.game.steps;
      for (let i = 0; i < 8; i++) { mmr.input.tap(i % 2 ? 'dash' : 'item'); mmr.step(6); } const steps = s.game.steps - was;
      await mmr.goto('train', { kind: 'bench', back: 'title' }); s.kg = 25; mmr.step(30); s.start(); mmr.step(62); for (let i = 0;
        i < 200; i++) { if (i % 7 === 0) mmr.input.tap('jump'); mmr.step(1); } return { steps, reps: s.game.reps }; });
    check(pad.steps >= 7 && pad.reps >= 1, JSON.stringify(pad)); const e = await p.eval(() => { const s = mmr.app.scenes.train;
      mmr.input.device = 'touch'; s.start(); mmr.step(62); return s.game.e; });
    await p.touch('touchStart', [[420, 340]]); await p.touch('touchEnd', []); check(await p.eval(() => mmr.app.scenes.train.game.e) > e,
      'касание не жмёт штангу');
  },
};
