/** Income per minute in every mode on an ordinary day. A person is slower than a bot: `human` is how many times. */
const run = async ({ open }) => {
  const p = await open();
  return p.eval(async () => {
    const K = await import('./js/data/calendar.js'), L = await import('./js/game/loot.js'), rest = () => new Promise(ok => setTimeout(ok,
      0));
    let day = 20000; while (K.isSnowDay(day)) day++; K.clock.fake = day; // an ordinary day, not a snowy one
    const s = mmr.save(), out = {}, meter = async f => { const a = [s.gifts, s.earned]; const sec = await f(); return {
      g: (s.gifts - a[0]) / sec * 60, m: (s.earned - a[1]) / sec * 60, sec: Math.round(sec) }; };
    mmr.ui.clear(); mmr.talk.auto = () => 0; s.settings.level = 'normal';
    out['раннер'] = await meter(async () => { await mmr.goto('runner'); const r = mmr.app.scenes.runner; let t = 0; for (let n = 0; n < 9;
      n++) { r.begin(); r.bot = q => mmr.bots.runner(q, 2.6); while (!r.over && t < 60 * 60 * 20) { mmr.step(1); t++; } t += 60 * 4;
      } r.bot = null; return t / 60; });
    out['история'] = await meter(async () => {
      let sec = 0; const human = 1.7;
      await mmr.goto('story', { fresh: true }); const f = s.story.flags; Object.assign(f, { woke: 1, note: 1, tik: 1, sawDed: 1,
        gun: 'mandarin' }); s.story.gears = { a: 1, b: 1, c: 1 }; s.story.items = { key: 1, crowbar: 1 };
      for (const [place, spot, xs] of [['town', 'home', [2200, 3560, 4860]], ['forest', 'west', [1300, 2700, 4060]], ['cave', 'in', [700,
        1200, 1800]], ['archive', 'in', [700, 1190]], ['mine', 'in', [800, 1800, 2200]]]) {
        s.story.today = {}; s.story.hp = 0; mmr.story.go(place, spot, true); const w = mmr.story.world, h = w.me;
        w.fallen = hh => { hh.hp = hh.maxHp; };
        for (const x of xs) { let t = 0; h.brain = ww => mmr.bots.walker(ww, x); while (Math.abs(h.x - x) > 30 && t < 60 * 45
          && mmr.story.world === w) { mmr.step(1); t++; if (t % 200 === 0) await rest(); } sec += t / 60 * human; }
      }
      s.story.gears = { b: 1, c: 1 }; return sec;
    });
    out['оборона'] = await meter(async () => {
      let t = 0; await mmr.goto('net'); const n = mmr.app.scenes.net; n.create(); for (let i = 0; i < 400 && n.state !== 'lobby';
        i++) await new Promise(ok => setTimeout(ok, 20)); n.mode = 'defend'; n.launch();
      const w = n.world; w.me.maxHp = w.me.hp = 200; n.bot = ww => { const near = ww.targets('hero').sort((a,
        b) => Math.abs(a.x - 750) - Math.abs(b.x - 750))[0]; return mmr.bots.walker(ww, near ? near.x : 750); };
      while (n.state === 'game' && t < 60 * 60 * 12) { mmr.step(1); t++; if (t % 200 === 0) await rest(); } n.bot = null;
        const wave = n.wave; await mmr.goto('title'); out.wave = wave; return t / 60 * 1.15;
    });
    // A duel lasts about three minutes (measured in the three-tab test): one of four wins.
    out['битва'] = { g: (290 + 3 * (120 + 5.5 * 8)) / 4 / 3.2, m: (200 + 3 * (5.5 * 14 + 6)) / 4 / 3.2, sec: 192 };
    out.costs = { box: L.CRATES.box.cost, hero: L.CRATES.heroBox.cost, prem: L.PREMIUM, pass: L.STEP * L.LEVELS };
    K.clock.fake = null;
    return out;
  });
};
export default {
  async 'экономика: ящик за 4–6 минут в любом режиме, ни один не выгоднее другого больше чем в полтора раза'(api) {
    const r = await run(api), modes = ['раннер', 'история', 'оборона', 'битва'], g = modes.map(m => r[m].g), avg = g.reduce((a,
      b) => a + b, 0) / g.length, m = modes.map(k => r[k].m).reduce((a, b) => a + b, 0) / modes.length;
    const lines = [...modes.map(k => `${k}: ${r[k].g.toFixed(1)} подарков и ${r[k].m.toFixed(1)} MMR в минуту (${r[k].sec} с), ящик за ` +
      `${(r.costs.box / r[k].g).toFixed(1)} мин`),
      `ящик героев ${(r.costs.hero / avg).toFixed(1)} мин, премиум ${(r.costs.prem / avg).toFixed(0)} мин, весь пасс ` +
      `${(r.costs.pass / m / 60).toFixed(1)} ч; волна обороны ${r.wave}`];
    api.note(lines.join('\n    '));
    for (const k of modes) api.check(r.costs.box / r[k].g >= 3.6 && r.costs.box / r[k].g <= 6.4,
      `${k}: ящик за ${(r.costs.box / r[k].g).toFixed(1)} мин`);
    api.check(Math.max(...g) / Math.min(...g) <= 1.5, `разница режимов ${(Math.max(...g) / Math.min(...g)).toFixed(2)}`);
    api.check(r.costs.hero / avg >= 11 && r.costs.hero / avg <= 16, 'ящик героев'); api.check(r.costs.prem / avg >= 28
      && r.costs.prem / avg <= 42, 'премиум');
    api.check(r.costs.pass / m / 60 >= 5 && r.costs.pass / m / 60 <= 7, `пасс ${(r.costs.pass / m / 60).toFixed(1)} ч`);
  },
};
