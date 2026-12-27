import { robot } from '../lib/walk.mjs';

/** Income per minute in every mode on an ordinary day. A person is slower than a bot: `human` is how many times. */
const tale = async (open, seed) => {
  const p = await open();
  await p.eval(robot);
  return p.eval(async seed => { mmr.talk.auto = o => Math.max(0, o.findIndex(t => t.includes('Запустить часы'))); mmr.seed(seed);
    return R.play(false); }, seed);
};
const run = async ({ open }) => {
  // The whole story on foot, three times: boxes for bosses count at their price, a person is slower than the robot and reads the lines.
  const tales = await Promise.all([11, 12, 13].map(seed => tale(open, seed))), min = tales.reduce((n, t) => n + t.human, 0);
  const p = await open(), story = { g: tales.reduce((n, t) => n + t.gifts * t.human, 0) / min, m: tales.reduce((n,
    t) => n + t.mmr * t.human,
    0) / min, sec: Math.round(min * 60) };
  return p.eval(async story => {
    const K = await import('./js/data/calendar.js'), L = await import('./js/game/loot.js'), rest = () => new Promise(ok => setTimeout(ok,
      0));
    let day = 20000; while (K.isSnowDay(day)) day++; K.clock.fake = day; // an ordinary day, not a snowy one
    const s = mmr.save(), out = {}, meter = async f => { const a = [s.gifts, s.earned]; const sec = await f(); return {
      g: (s.gifts - a[0]) / sec * 60, m: (s.earned - a[1]) / sec * 60, sec: Math.round(sec) }; };
    mmr.ui.clear(); mmr.talk.auto = () => 0; s.settings.level = 'normal';
    out['раннер'] = await meter(async () => { await mmr.goto('runner'); const r = mmr.app.scenes.runner; let t = 0; for (let n = 0;
      n < 24; n++) { r.begin(); r.bot = q => mmr.bots.runner(q, 2.6); for (let k = 0; !r.over && k < 60 * 300; k++) { mmr.step(1); t++; }
      t += 60 * 4; if (n % 4 === 0) await rest(); } r.bot = null; return t / 60; });
    out['оборона'] = await meter(async () => {
      let t = 0; const n = mmr.app.scenes.net;
      for (let k = 0; k < 4; k++) { // one siege is short and moody: four of them make a fair average
        await mmr.goto('net'); n.create(); for (let i = 0; i < 400 && n.state !== 'lobby'; i++) await new Promise(ok => setTimeout(ok, 20));
        n.mode = 'defend'; n.launch();
        const w = n.world; w.me.maxHp = w.me.hp = 200; n.bot = ww => { const near = ww.targets('hero').sort((a,
          b) => Math.abs(a.x - 750) - Math.abs(b.x - 750))[0]; return mmr.bots.walker(ww, near ? near.x : 750); };
        for (let q = 0; n.state === 'game' && q < 60 * 60 * 12; q++) { mmr.step(1); t++; if (t % 200 === 0) await rest(); }
        n.bot = null; out.wave = n.wave; await mmr.goto('title');
      }
      return t / 60 * 1.15;
    });
    // The three-tab test plays real matches: about 3.9 minutes, one wins, the others get 5.7 hits on average.
    const { battlePay } = await import('./js/game/progress.js');
    out['битва'] = { g: (battlePay(3.9, 10, true) + 3 * battlePay(3.9, 5.7, false)) / 4 / 3.9, m: (200 + 3 * (5.7 * 14 + 6)) / 4 / 3.9,
      sec: 234 };
    out.costs = { box: L.CRATES.box.cost, hero: L.CRATES.heroBox.cost, prem: L.PREMIUM, pass: L.STEP * L.LEVELS };
    K.clock.fake = null;
    return { ...out, история: story };
  }, story);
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
    for (const k of modes) api.check(r.costs.box / r[k].g >= 4 && r.costs.box / r[k].g <= 6,
      `${k}: ящик за ${(r.costs.box / r[k].g).toFixed(1)} мин`);
    api.check(Math.max(...g) / Math.min(...g) <= 1.5, `разница режимов ${(Math.max(...g) / Math.min(...g)).toFixed(2)}`);
    api.check(r.costs.hero / avg >= 12 && r.costs.hero / avg <= 15, 'ящик героев'); api.check(r.costs.prem / avg >= 30
      && r.costs.prem / avg <= 40, 'премиум');
    api.check(r.costs.pass / m / 60 >= 5 && r.costs.pass / m / 60 <= 7, `пасс ${(r.costs.pass / m / 60).toFixed(1)} ч`);
  },
};
