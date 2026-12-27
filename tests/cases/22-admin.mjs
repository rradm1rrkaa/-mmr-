/** The presenter: any boss, any scene, any ending and any place at once, and nobody else gets the same buttons. */
const presenter = async open => {
  const p = await open({ title: 1 });
  await p.eval(async () => {
    const { signIn } = await import('./js/core/save.js'), { adminSave } = await import('./js/game/admin.js');
    signIn({ id: '0123456789abcdef0123', name: 'Ведущий', admin: true }, adminSave);
    window.adm = await import('./js/ui/admin.js'); window.acc = await import('./js/game/admin.js');
    mmr.app.scenes.title.leave(); await mmr.goto('title');
  });
  return p;
};
export default {
  async 'пульт: каждый босс сразу и со сценой, герой уже на арене, оружие прилетает'({ open, check, note }) {
    const p = await presenter(open);
    const r = await p.eval(async () => {
      const out = {};
      for (const id of Object.keys(adm.BOSSES)) for (const quick of [true, false]) {
        mmr.talk.log.length = 0;
        await adm.toBoss(id, quick);
        for (let i = 0; i < 50 && !mmr.story.world.fight; i++) await new Promise(ok => setTimeout(ok, 10));
        const w = mmr.story.world, b = w.fight, box = w.level.arena, h = w.me; mmr.step(60 * 4); mmr.draw();
        out[`${id} ${quick ? 'бой' : 'сцена'}`] = { name: b?.name, in: h.x > box.x0 && h.x < box.x1, red: id !== 'roof'
          || b?.sheet === (await import('./js/art/sheets.js')).sheet('moroz'), said: mmr.talk.log.length, place: mmr.save().story.place,
          gun: w.items.some(i => i.kind === 'arm') || h.slots.filter(Boolean).length > 1 };
      }
      return out;
    });
    const list = Object.entries(r);
    check(list.length === 8, `боёв ${list.length}`);
    for (const [k, v] of list) check(v.name && v.in && v.red && v.gun && (k.endsWith('бой') ? v.said === 0 : v.said > 1),
      `${k}: ${JSON.stringify(v)}`);
    note(list.filter(([k]) => k.endsWith('бой')).map(([, v]) => v.name).join(', '));
  },
  async 'пульт: сцены, три концовки и все места, а своя история потом на месте'({ open, check, note }) {
    const p = await presenter(open);
    const r = await p.eval(async () => {
      const s = mmr.save(), out = { scenes: [], places: [], ends: [] }, { newStory } = await import('./js/story/state.js'),
        { PLACES } = await import('./js/story/places.js');
      s.story = Object.assign(newStory(), { day: 3, place: 'gym', spot: 'in', flags: { woke: true, mine: true } }); s.fork = { day: 2 };
      const places = JSON.stringify(s.book.places);
      for (const id of ['wake', 'ice', 'tik', 'nyura', 'cat', 'tolik', 'snegur']) { mmr.talk.log.length = 0; await adm.toScene(id);
        for (let i = 0; i < 40; i++) { mmr.step(3); await new Promise(ok => setTimeout(ok, 5)); } mmr.draw();
        out.scenes.push([id, s.story.place, mmr.talk.log.length]); }
      for (const id of Object.keys(PLACES)) { await adm.toPlace(id); mmr.step(30); mmr.draw(); out.places.push([id, s.story.place]); }
      out.book = JSON.stringify(s.book.places) === places;
      for (const id of ['january', 'loop', 'remember']) { mmr.talk.log.length = 0; const n = s.endings[id]; await adm.toEnding(id);
        out.ends.push([id, mmr.app.name, mmr.talk.log.includes(`ending: ${id}`), s.endings[id] === n + 1]); }
      out.own = [s.story.day, s.story.place, s.story.flags.mine, s.fork.day, s.tour];
      return out;
    });
    check(r.scenes.map(q => q[1]).join() === 'home,town,town,town,cave,town,cellar', `сцены: ${JSON.stringify(r.scenes)}`);
    check(r.scenes.slice(2).every(q => q[2] >= 2), `в сцене никто не говорит: ${JSON.stringify(r.scenes)}`);
    check(r.places.length === 13 && r.places.every(([a, b]) => a === b), `места: ${JSON.stringify(r.places)}`);
    check(r.ends.every(([, at, seen, counted]) => at === 'title' && seen && counted), `концовки: ${JSON.stringify(r.ends)}`);
    check(JSON.stringify(r.own) === JSON.stringify([3, 'gym', true, 2, null]), `своя история потерялась: ${JSON.stringify(r.own)}`);
    note(`мест ${r.places.length}, сцен ${r.scenes.length}, концовок ${r.ends.length}`);
  },
  async 'пульт видит только ведущий: кнопка, F2, кошелёк, вещи, неуязвимость'({ open, check }) {
    const p = await open({ title: 1 }), key = () => dispatchEvent(new KeyboardEvent('keydown', { code: 'F2', cancelable: true }));
    await p.eval(() => { mmr.talk.auto = null; });
    await p.eval(key);
    check(!await p.eval(() => mmr.ui.has('admin') || document.querySelector('.title').textContent.includes('Пульт')), 'пульт виден всем');
    const q = await presenter(open);
    await q.eval(key);
    const r = await q.eval(async () => {
      const s = mmr.save(), out = { open: mmr.ui.has('admin') }, press = t => [...document.querySelectorAll('.window button')].find(b => b
        .textContent.startsWith(t)).click(), L = await import('./js/game/loot.js');
      Object.assign(s, { gifts: 1, mmr: 1 }); press('Пополнить'); out.rich = [s.gifts, s.mmr];
      press('Убрать все вещи'); out.none = Object.entries(L.KINDS).reduce((n, [k, v]) => n + Object.keys(v.table).filter(id => L.owned(k,
        id)).length, 0);
      const { percent } = await import('./js/game/book.js'); out.book = percent();
      press('Открыть все вещи'); out.all = Object.entries(L.KINDS).every(([k, v]) => Object.keys(v.table).every(id => L.owned(k, id)));
      press('Неуязвимость: нет'); out.god = s.god;
      await adm.toPlace('forest'); const h = mmr.story.world.me, hp = h.hp; mmr.story.world.safe = false; h.inv = 0;
      out.hit = h.hurt(30, 0, 'проба'); out.hp = h.hp === hp; s.god = false; h.inv = 0; out.hurt = h.hurt(30, 0, 'проба');
      return out;
    });
    check(r.open && r.rich.every(n => n === 999999999), JSON.stringify(r));
    check(r.none === 1 && r.all && r.book === 100, `вещи: ${JSON.stringify(r)}`);
    check(r.god && r.hit === false && r.hp && r.hurt, `неуязвимость: ${JSON.stringify(r)}`);
  },
};
