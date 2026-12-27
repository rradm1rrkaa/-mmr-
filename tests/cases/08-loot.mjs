const mod = path => `import('./js/${path}')`;
export default {
  async 'шансы сходятся с таблицей на 10 000 открытий, эпик не позже 20-го'({ open, check, note }) {
    const p = await open();
    const r = await p.eval(`(async () => {
      const L = await ${mod('game/loot.js')}, P = await ${mod('art/palette.js')}, n = 10000, plain = {}, real = {}, st = { pity: 0 };
      let gap = 0, worst = 0, heroOnly = 0;
      for (let i = 0; i < n; i++) { const k = L.rollRarity(); plain[k] = (plain[k] || 0) + 1; }
      for (let i = 0; i < n; i++) { const t = L.draw(st); real[t.rare] = (real[t.rare] || 0) + 1; gap++;
        if (P.RARITY_ORDER.indexOf(t.rare) >= 3) { worst = Math.max(worst, gap); gap = 0; } }
      const s2 = { pity: 0 }; for (let i = 0; i < 2000; i++) if (L.draw(s2, true).kind === 'hero') heroOnly++;
      const empty = P.RARITY_ORDER.filter(k => !L.pool(k).length || !L.pool(k, true).length);
      return { plain, real, worst, heroOnly, empty, want: Object.fromEntries(P.RARITY_ORDER.map(k => [k, P.RARITY[k].chance])),
        sum: P.RARITY_ORDER.reduce((a, k) => a + P.RARITY[k].chance, 0) };
    })()`);
    check(Math.abs(r.sum - 100) < 1e-9, `сумма шансов ${r.sum}`);
    check(r.empty.length === 0, `пустые редкости: ${r.empty}`);
    const rows = Object.entries(r.want).map(([k, w]) => { const got = (r.plain[k] || 0) / 100,
      err = 3.6 * Math.sqrt(w * (100 - w) / 10000); check(Math.abs(got - w) <= err,
      `${k}: ${got}% вместо ${w}% (допуск ${err.toFixed(2)})`); return `${k} ${got}/${w}`; });
    check(r.worst <= 20, `эпик пришлось ждать ${r.worst} ящиков`);
    check(r.heroOnly === 2000, 'из ящика героев выпал не герой');
    const top = ['epic', 'myth', 'legend', 'chroma'].reduce((a, k) => a + (r.real[k] || 0), 0) / 100;
    note(`${rows.join(', ')}; с гарантией эпик+ ${top}%, дольше всего ждали эпик ${r.worst} ящиков`);
  },
  async 'покупка, повтор, пасс и день снега считают честно'({ open, check }) {
    const p = await open();
    const r = await p.eval(`(async () => {
      const L = await ${mod('game/loot.js')}, K = await ${mod('data/calendar.js')}, s = mmr.save(), out = {};
      s.gifts = 50; out.poor = L.buy('hero', 'punk'); s.gifts = 99999; const c = L.price('hero', 'zaya'); out.rich = L.buy('hero',
        'zaya') && s.gifts === 99999 - c; out.twice = L.buy('hero', 'zaya');
      const before = s.gifts; out.rep = L.grant('hero', 'zaya').repeat === s.gifts - before && s.gifts > before;
      s.earned = 0; out.early = L.claim('free', 1); s.earned = L.STEP * 30; s.premium = false; out.shut = L.claim('prem', 30);
        out.free = !!L.claim('free', 30); out.again = L.claim('free', 30); s.premium = true; out.prem = !!L.claim('prem', 30)
        && !!s.heroes.punk; out.levels = [L.PASS.free.length, L.PASS.prem.length];
      let bad = 0; for (let w = 2900; w < 3100; w++) { let n = 0; for (let d = 0; d < 7; d++) if (K.isSnowDay(w * 7 - 3 + d)) n++;
        if (n !== 3) bad++; } out.badWeeks = bad;
      K.clock.fake = K.dayNumber(); while (!K.isSnowDay()) K.clock.fake++; const box = s.box; out.snow = L.snowGift() && !L.snowGift()
        && s.box === box + 1; K.clock.fake = null; s.mmr = 10; s.box = 0; s.rankBox = 0; out.noMmr = L.openCrate('rankBox'); s.mmr = 500;
        const e = s.earned;
        out.rank = !!L.openCrate('rankBox') && s.mmr === 100 && s.earned === e;
      return out;
    })()`);
    check(!r.poor && r.rich && !r.twice && r.rep, `покупки: ${JSON.stringify(r)}`);
    check(r.early === null && r.shut === null && r.free && r.again === null && r.prem && r.levels.join() === '30,30',
      `пасс: ${JSON.stringify(r)}`);
    check(r.badWeeks === 0, `недель без трёх снежных дней: ${r.badWeeks}`);
    check(r.noMmr === null && r.rank, 'ранговый ящик');
    check(r.snow, 'подарок дня снега выдан не один раз');
  },
  async 'экраны ларька, шкафчика, ящиков, пасса и настроек открываются и закрываются'({ open, check }) {
    const p = await open({ title: 1 });
    const r = await p.eval(async () => {
      const wait = ms => new Promise(ok => setTimeout(ok, ms)), out = [];
      mmr.talk.auto = null;
      for (const name of ['Пасс', 'Шкафчик', 'Ларёк', 'Ящики', 'Настройки', 'Календарь', 'День снега!']) {
        const b = [...document.querySelectorAll('.title button')].find(q => q.textContent.startsWith(name));
        if (!b) continue;
        b.click(); await wait(60); mmr.step(3);
        const w = document.querySelector('.window'), n = w?.querySelectorAll('button').length;
        for (const t of [...(w?.querySelectorAll('.tabs button') || [])]) {
          [...document.querySelectorAll('.window .tabs button')].find(q => q.textContent === t.textContent)?.click(); await wait(10);
          mmr.step(2); }
        out.push(`${name}:${n}`);
        document.querySelector('.window .close')?.click(); await wait(30); mmr.step(1);
        if (document.querySelector('.window')) out.push(`${name} не закрылся`);
      }
      return out;
    });
    check(r.length === 6 && r.every(x => /:\d+$/.test(x)), r.join(', '));
  },
  async 'каждое окно истории открывается: журнал, пауза, ларёк, шкафчик, кодовый замок, зал, мультиплеер, финал'({ open, check }) {
    const p = await open(), wait = ms => new Promise(ok => setTimeout(ok, ms)), seen = [];
    const go = (place, x) => p.eval(async (place, x) => { mmr.ui.clear(); mmr.talk.auto = () => 0; mmr.talk.busy = false;
      mmr.story.running = false;
      await mmr.goto('story', { fresh: true }); const s = mmr.save().story; Object.assign(s.flags, { woke: 1, note: 1, tik: 1, sawDed: 1,
      gena: 1, gym: 1, l1: 1, l2: 1, houseTip: 1 }); s.memory = { photo: 1 }; mmr.story.go(place, 'in', true);
      if (mmr.story.world.nb) mmr.story.world.nb.away = true; mmr.story.world.foes = []; mmr.story.world.me.x = x; mmr.step(5);
      mmr.talk.auto = null; }, place, x);
    const look = async (name, text) => { await wait(120); await p.eval(() => { mmr.step(2); mmr.draw(); });
      const got = await p.eval(() => document.getElementById('ui').textContent); check(got.includes(text),
      `${name}: нет «${text}», есть «${got.slice(0, 80)}»`); seen.push(name); };
    const press = k => p.eval(k => { mmr.input.tap(k); mmr.step(1); }, k);
    await go('town', 1500); await press('journal'); await look('журнал', 'Воспоминания: 1 из 5');
    await go('town', 1500); await press('pause'); await look('пауза', 'Дальше');
    await go('town', 1500); await p.eval(() => mmr.story.shop()); await look('ларёк', 'Ларёк Геннадия');
    await go('home', 442); await press('use'); await look('шкафчик', 'Шкафчик');
    await go('house', 1094); await press('use'); await look('замок', 'Кодовый замок');
    await go('gym', 270); await press('use'); await new Promise(ok => setTimeout(ok, 500)); await look('зал', 'Жим лёжа');
    await p.eval(async () => { mmr.ui.clear(); await mmr.goto('net'); }); await look('сеть', 'Создать комнату');
    await go('town', 1500); await p.eval(() => { mmr.talk.auto = () => 0; }); await p.eval(async () => { const {
      finale } = await import('./js/story/ending.js'); for (const k of ['january', 'loop', 'remember']) { await mmr.goto('story', {
      fresh: true }); await finale(mmr.story, k); mmr.draw(); } });
    check(seen.length === 7 && await p.eval(() => Object.keys(mmr.save().endings).length === 3), seen.join());
  },
};
