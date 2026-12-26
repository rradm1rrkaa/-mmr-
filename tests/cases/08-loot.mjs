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
      s.mmr = 10; s.box = 0; s.rankBox = 0; out.noMmr = L.openCrate('rankBox'); s.mmr = 500; const e = s.earned;
        out.rank = !!L.openCrate('rankBox') && s.mmr === 100 && s.earned === e;
      return out;
    })()`);
    check(!r.poor && r.rich && !r.twice && r.rep, `покупки: ${JSON.stringify(r)}`);
    check(r.early === null && r.shut === null && r.free && r.again === null && r.prem && r.levels.join() === '30,30',
      `пасс: ${JSON.stringify(r)}`);
    check(r.badWeeks === 0, `недель без трёх снежных дней: ${r.badWeeks}`);
    check(r.noMmr === null && r.rank, 'ранговый ящик');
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
};
