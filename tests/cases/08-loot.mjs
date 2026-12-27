const mod = path => `import('./js/${path}')`;
export default {
  async 'шансы сходятся с таблицей на 10 000 открытий, эпик не позже 20-го, вещей пасса в ящиках нет'({ open, check, note }) {
    const p = await open();
    const r = await p.eval(`(async () => {
      const L = await ${mod('game/loot.js')}, P = await ${mod('art/palette.js')}, n = 10000, plain = {}, hero = {}, real = {},
        st = { pity: 0 }, epic = P.RARITY_ORDER.indexOf('epic');
      let gap = 0, worst = 0, heroOnly = 0, pass = 0;
      for (let i = 0; i < n; i++) { const k = L.rollRarity(); plain[k] = (plain[k] || 0) + 1; }
      for (let i = 0; i < n; i++) { const k = L.rollRarity(Math.random, 0, true); hero[k] = (hero[k] || 0) + 1; }
      for (let i = 0; i < n; i++) { const t = L.draw(st); real[t.rare] = (real[t.rare] || 0) + 1; gap++;
        if (L.passThing(t.kind, t.id)) pass++;
        if (P.RARITY_ORDER.indexOf(t.rare) >= epic) { worst = Math.max(worst, gap); gap = 0; } }
      const s2 = { pity: 0 }; for (let i = 0; i < 2000; i++) { const t = L.draw(s2, true); if (t.kind === 'hero') heroOnly++;
        if (L.passThing(t.kind, t.id)) pass++; }
      // What a crate returns to somebody who already owns everything: it must never pay for the next one.
      const back = only => L.odds(only).reduce((sum, [k, c]) => { const l = L.pool(k, only);
        return sum + c / 100 * l.reduce((q, t) => q + L.repeatOf(t.kind, t.id), 0) / l.length; }, 0);
      const empty = [false, true].flatMap(only => L.odds(only).filter(([k]) => !L.pool(k, only).length)).length;
      return { plain, hero, real, worst, heroOnly, pass, empty, want: Object.fromEntries(L.odds()),
        wantHero: Object.fromEntries(L.odds(true)),
        back: [back(false), back(true)], cost: [L.CRATES.box.cost, L.CRATES.heroBox.cost] };
    })()`);
    const near = (got, want, where) => Object.entries(want).map(([k, w]) => { const g = (got[k] || 0) / 100,
      err = 3.6 * Math.sqrt(w * (100 - w) / 10000); check(Math.abs(g - w) <= err,
      `${where}, ${k}: ${g}% вместо ${w.toFixed(2)}% (допуск ${err.toFixed(2)})`); return `${k} ${g}/${w.toFixed(1)}`; });
    for (const w of [r.want, r.wantHero]) check(Math.abs(Object.values(w).reduce((a, q) => a + q, 0) - 100) < 1e-9, 'сумма шансов не 100');
    check(r.empty === 0, 'в таблице шансов есть редкость, из которой нечему выпасть');
    const rows = near(r.plain, r.want, 'ящик'), heroes = near(r.hero, r.wantHero, 'ящик героев');
    check(r.worst <= 20, `эпик пришлось ждать ${r.worst} ящиков`);
    check(r.heroOnly === 2000, 'из ящика героев выпал не герой');
    check(r.pass === 0, `из ящиков выпало вещей пасса: ${r.pass}`);
    r.back.forEach((b, i) => check(b < r.cost[i] * 0.9,
      `ящик за ${r.cost[i]} возвращает повторами ${b.toFixed(0)}: его можно открывать вечно`));
    const top = ['epic', 'myth', 'legend', 'chroma'].reduce((q, k) => q + (r.real[k] || 0), 0) / 100;
    note(`${rows.join(', ')}; с гарантией эпик+ ${top}%, дольше всего ждали эпик ${r.worst} ящиков`);
    note(`ящик героев: ${heroes.join(', ')}; повторами возвращается ${r.back.map(b => b.toFixed(0)).join(' и ')} из ${r.cost.join(' и ')}`);
  },
  async 'покупка, повтор, пасс и день снега считают честно'({ open, check }) {
    const p = await open();
    const r = await p.eval(`(async () => {
      const L = await ${mod('game/loot.js')}, K = await ${mod('data/calendar.js')}, s = mmr.save(), out = {};
      s.gifts = 50; out.poor = L.buy('hero', 'fur'); s.gifts = 99999; const c = L.price('hero', 'akashi'); out.rich = L.buy('hero',
        'akashi') && s.gifts === 99999 - c; out.twice = L.buy('hero', 'akashi');
      const before = s.gifts, full = L.costOf('hero', 'akashi'); out.rep = L.grant('hero', 'akashi').repeat === s.gifts - before
        && s.gifts - before === Math.round(full * 0.4);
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
  async 'вещи пасса не продаются и не бывают товаром дня, Подписка+ только после двух часов игры'({ open, check, note }) {
    const p = await open({ title: 1 });
    const r = await p.eval(`(async () => {
      const L = await ${mod('game/loot.js')}, s = mmr.save(), out = { bought: [], deals: 0, wrong: [] };
      s.gifts = 9e6;
      const all = Object.entries(L.KINDS).flatMap(([k, v]) => Object.keys(v.table).filter(id => id !== 'teacher').map(id => [k, id]));
      const pass = all.filter(([k, id]) => L.passThing(k, id));
      for (const [k, id] of pass) if (L.buy(k, id)) out.bought.push(id);
      for (const [k, id] of pass) { const q = L.passThing(k, id); if (L.PASS[q.lane][q.n - 1][k] !== id) out.wrong.push(id); }
      for (let d = 20000; d < 21000; d++) { const t = L.deal(d); if (L.passThing(t.kind, t.id)) out.deals++; }
      out.spent = 9e6 - s.gifts; out.pass = pass.length; out.all = all.length;
      out.free = all.filter(([k, id]) => !L.passThing(k, id)).every(([k, id]) => L.buy(k, id));
      s.gifts = 9e6; s.premium = false; s.played = L.PLAYED - 1; out.early = L.subscribe(); s.gifts = 10; s.played = L.PLAYED;
      out.poor = L.subscribe(); s.gifts = L.PREMIUM; out.ok = L.subscribe() && s.premium && s.gifts === 0; out.twice = L.subscribe();
      return out;
    })()`);
    check(!r.bought.length && r.spent === 0, `вещи пасса проданы: ${r.bought}`);
    check(!r.wrong.length, `уровень пасса указан неверно: ${r.wrong}`);
    check(r.deals === 0, 'вещь пасса стала товаром дня');
    check(r.free, 'обычная вещь не продаётся');
    check(!r.early && !r.poor && r.ok && !r.twice, `Подписка+: ${JSON.stringify(r)}`);
    note(`только в пассе ${r.pass} вещей из ${r.all}`);
    // The same rules on the screen: a newcomer sees how long is left, a thing of the pass has no price.
    const ui = await p.eval(async () => {
      const wait = ms => new Promise(ok => setTimeout(ok, ms)), s = mmr.save(), out = {};
      mmr.talk.auto = null;
      const open = async name => { [...document.querySelectorAll('.title button')].find(q => q.textContent.startsWith(name)).click();
        await wait(40); mmr.step(2); };
      const shut = async () => { document.querySelector('.window .close').click(); await wait(20); mmr.step(1); };
      Object.assign(s, { premium: false, played: 3600, gifts: 9e6 });
      await open('Пасс'); out.pass = document.querySelector('.window').textContent; await shut();
      Object.assign(s, { heroes: { teacher: 1 } });
      await open('Ларёк');
      [...document.querySelectorAll('.window .tabs button')].find(q => q.textContent === 'Герои').click(); await wait(20);
      const card = [...document.querySelectorAll('.window .card')].find(q => q.textContent.includes('меллстрой')
        && !q.textContent.includes('Хромо'));
      out.card = card.textContent; card.click(); await wait(20); out.side = document.querySelector('.try').textContent;
      await shut();
      return out;
    });
    check(ui.pass.includes('Осталось 1 ч'), `в пассе не видно, сколько осталось: ${ui.pass.slice(-160)}`);
    check(ui.card.includes('Пасс, ур. 30'), `карточка: ${ui.card}`);
    check(ui.side.includes('Открыть пасс') && !ui.side.includes('Купить'), `боковая панель: ${ui.side}`);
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
