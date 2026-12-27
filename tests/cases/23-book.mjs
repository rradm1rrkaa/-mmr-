/** The book of progress: honest percents, things that were done stay done, old saves are not robbed. */
export default {
  async 'книжка: у новичка почти ноль, у прошедшего всё сто, сделанное не пропадает'({ open, check, note }) {
    const p = await open();
    const r = await p.eval(async () => {
      const B = await import('./js/game/book.js'), s = mmr.save(), out = { n: B.FEATS.length, ids: new Set(B.FEATS.map(f => f.id)).size };
      out.start = B.percent(); out.bad = B.FEATS.filter(f => !(f.need > 0) || !Number.isFinite(Number(f.now(s) || 0))).map(f => f.id);
      s.claw.wins = 1; out.news = B.look().map(f => f.id); s.claw.wins = 0; out.kept = B.done(B.FEATS.find(f => f.id === 'claw1'));
      s.runner.best = 1000; out.half = B.part(B.FEATS.find(f => f.id === 'run2'));
      const steps = []; for (const f of B.FEATS) { s.book.feats[f.id] = 1; steps.push(B.percent()); }
      out.steps = steps.every((v, i) => !i || v >= steps[i - 1]); out.last = steps.slice(-2);
      return out;
    });
    check(r.n >= 30 && r.ids === r.n && !r.bad.length, `строк ${r.n}, одинаковых ${r.n - r.ids}, сломанных ${r.bad}`);
    check(r.start <= 1, `новичок начинает с ${r.start}%`);
    check(r.news.join() === 'claw1' && r.kept, `новое: ${r.news}, осталось: ${r.kept}`);
    check(r.half === 0.5, `половина дела считается как ${r.half}`);
    check(r.steps && r.last[1] === 100 && r.last[0] < 100, `проценты растут неровно: ${r.last}`);
    note(`строк в книжке: ${r.n}`);
  },
  async 'книжка: игра сама отмечает улицу, босса, воспоминание и концовку, старое сохранение не обижено'({ open, check }) {
    const p = await open();
    const r = await p.eval(async () => {
      const B = await import('./js/game/book.js'), S = await import('./js/core/save.js'), out = {}, s = S.save;
      await mmr.goto('story', { fresh: true }); Object.assign(s.story.flags, { woke: 1, note: 1 }); mmr.story.go('town', 'home');
      mmr.step(70); out.town = !!s.book.feats.out; out.unread = s.book.unread;
      mmr.story.remember('photo'); out.memory = s.book.memories.photo;
      mmr.story.go('lair', 'boss'); mmr.step(5); const w = mmr.story.world; w.me.x = 250; mmr.step(5);
      for (let i = 0; i < 60 && !w.fight; i++) { mmr.step(1); await new Promise(ok => setTimeout(ok, 5)); }
      w.fight.hp = 1; w.fight.st = 'stun'; w.damage(w.fight, 50, { sharp: true }); mmr.step(220); out.boss = s.book.bosses.lair;
      // A save from before the book: gears, a memory and one ending are known, nothing else is invented.
      const old = S.fresh(); delete old.book; old.endings = { january: 1 }; old.story = { gears: { a: 1 }, memory: { drawing: 1 },
        flags: {},
        place: 'forest' }; old.stats.kills = 60;
      S.replace(S.unpack({ game: 'mmr.exe', save: old })); B.catchUp(); const q = S.save.book;
      out.old = [q.bosses.archive, q.bosses.lair, q.bosses.roof, q.bosses.server, q.memories.drawing, q.memories.photo, q.feats.january,
        q.feats.kills1, q.feats.kills2, q.unread].map(v => v ?? 0).join();
      return out;
    });
    check(r.town && r.unread >= 1, `выход на улицу не отмечен: ${JSON.stringify(r)}`);
    check(r.memory === 1 && r.boss === 1, `воспоминание и босс: ${JSON.stringify(r)}`);
    check(r.old === '1,1,1,0,1,0,1,1,0,0', `старое сохранение: ${r.old}`);
  },
  async 'время игры идёт в игре и стоит в меню и на паузе'({ open, check }) {
    const p = await open({ title: 1 });
    const r = await p.eval(async () => {
      const s = mmr.save(), out = {}, t = () => Math.round(s.played * 10) / 10;
      mmr.step(120); out.title = t();
      await mmr.goto('runner'); const a = t(); mmr.step(120); out.game = t() - a;
      mmr.talk.auto = null; mmr.input.tap('pause'); mmr.step(2); const b = t(); mmr.step(120); out.pause = t() - b;
      return out;
    });
    check(r.title === 0 && Math.abs(r.game - 2) < 0.2 && r.pause === 0, JSON.stringify(r));
  },
  async 'кнопка «Во весь экран» обновляется сама: по нажатию, по Esc и при отказе браузера'({ open, check }) {
    const p = await open({ title: 1 });
    const r = await p.eval(async () => {
      const out = [], root = document.documentElement, wait = () => new Promise(ok => setTimeout(ok, 30));
      let now = null, refuse = false;
      Object.defineProperty(document, 'fullscreenElement', { configurable: true, get: () => now });
      const turn = v => { now = v; document.dispatchEvent(new Event('fullscreenchange')); };
      root.requestFullscreen = async () => { if (refuse) throw new Error('нельзя'); turn(root); };
      document.exitFullscreen = async () => turn(null);
      mmr.talk.auto = null;
      [...document.querySelectorAll('.title button')].find(b => b.textContent === 'Настройки').click(); await wait();
      const row = () => [...document.querySelectorAll('.window .set')].find(q => q.textContent.startsWith('Во весь экран'))
        .querySelector('button'),
        small = () => document.querySelector('.title .btn.full').classList.contains('go'), see = () => out.push(`${row().textContent} ${
          row().classList.contains('go')} ${small()}`);
      see(); row().click(); await wait(); see(); turn(null); see(); refuse = true; row().click(); await wait(); see();
      refuse = false; document.querySelector('.title .btn.full').click(); await wait(); see(); row().click(); await wait(); see();
      return out;
    });
    check(r.join('; ') === 'Нет false false; Да true true; Нет false false; Нет false false; Да true true; Нет false false', r.join('; '));
  },
};
