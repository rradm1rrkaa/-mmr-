/** Complaints of two independent reviewers that could come back unnoticed. Each case is one complaint. */
const begin = async (open, o) => { const p = await open(o); await p.eval(async () => { await mmr.goto('story', { fresh: true });
  mmr.step(5); }); return p; };
const nap = ms => new Promise(ok => setTimeout(ok, ms));
export default {
  async 'новичок: дверь ждёт будильник и записку, урок стрельбы появляется раньше врага'({ open, check, note }) {
    const p = await begin(open), r = await p.eval(async () => {
      const out = {}, S = () => mmr.save().story, W = () => mmr.story.world, use = label => W().uses.find(u => u.label.includes(label)
        && (!u.if || u.if()));
      await mmr.story.run(use('на улицу').fn); out.locked = S().place; Object.assign(S().flags, { woke: 1, note: 1, sawDed: 1 });
      await mmr.story.run(use('на улицу').fn); out.open = S().place; mmr.step(5);
      const w = W(), h = w.me; let tip = 0; h.brain = () => ({ left: 0, right: 1, up: 0, down: 0, jump: 0, jumpHeld: 0, dash: 0, use: 0,
        fire: 0, slot: -1, wheel: 0, aim: null });
      for (let i = 0; i < 60 * 14; i++) { mmr.step(1); if (w.level.tips.some(t => t.text.includes('стреляет')
        && Math.abs(t.x - h.x) < t.r)) tip++; if (w.foes[0].st !== 'idle') break; }
      out.tip = tip / 60; return out; });
    check(r.locked === 'home' && r.open === 'town', JSON.stringify(r)); check(r.tip > 1.5, `урок виден ${r.tip} с до первого врага`);
    note(`урок стрельбы виден ${r.tip.toFixed(1)} с до того, как первый враг заметит героя`);
  },
  async 'новичок: смерть в пещере предлагает очнуться у входа, пробел не закрывает итоги раннера'({ open, check }) {
    const p = await begin(open), r = await p.eval(async () => {
      const out = {}; mmr.talk.auto = null; Object.assign(mmr.save().story.flags, { woke: 1, note: 1, tik: 1 }); mmr.story.go('cave',
        'in', true);
      mmr.story.onDeath(mmr.story.world.me, 'Ледяная вода');
        const b = [...document.querySelectorAll('.btn')].find(q => q.textContent.includes('у входа'));
      out.button = !!b; b?.click(); out.place = mmr.save().story.place; out.day = mmr.save().story.day;
      await mmr.goto('runner'); const s = mmr.app.scenes.runner; mmr.step(30); s.onDeath(s.world.me, 'Барьер'); mmr.step(2);
      [...document.querySelectorAll('.btn')].find(q => q.textContent.includes('Ещё раз')).click(); out.over = s.over; mmr.step(50);
      [...document.querySelectorAll('.btn')].find(q => q.textContent.includes('Ещё раз')).click(); out.again = !s.over; return out; });
    check(r.button && r.place === 'cave' && r.day === 2, JSON.stringify(r)); check(r.over && r.again,
      `итоги раннера: ${JSON.stringify(r)}`);
  },
  async 'платформер: на полке у динозавра нельзя отсидеться'({ open, check, note }) {
    const p = await begin(open), r = await p.eval(async () => {
      let hits = 0, sec = 0; const s = mmr.save().story; Object.assign(s.flags, { woke: 1, note: 1, tik: 1, crack: 1 });
        mmr.story.onDeath = () => {};
      for (let n = 0; n < 4; n++) {
        mmr.story.go('server', 'boss', true); const w = mmr.story.world, h = w.me, b = w.bosses[0]; b.shown = false; b.begin();
          w.zones = []; w.supply = () => {}; h.x = 175; h.y = 262; mmr.step(5);
        h.brain = () => ({ left: 0, right: 0, up: 0, down: 0, jump: 0, jumpHeld: 0, dash: 0, use: 0, fire: 1, slot: -1, wheel: 0, aim: {
          x: 1, y: 0.1 } });
        let hp = h.hp; for (let i = 0; i < 60 * 40 && !b.dead; i++) { mmr.step(1); sec += 1 / 60; if (h.hp < hp) hits++;
          h.hp = hp = h.maxHp; h.x = 175; if (h.y > 300) h.y = 262; }
      }
      return { hits, sec }; });
    check(r.hits / r.sec * 60 > 6, `на полке за минуту достаётся ${(r.hits / r.sec * 60).toFixed(1)} раз`);
      note(`герой без движения на полке пропускает ${(r.hits / r.sec * 60).toFixed(1)} ударов в минуту`);
  },
  async 'секреты: луна на титуле трогается мышью, кот до просьбы засчитан, после концовки можно вернуться к выбору'({ open, check }) {
    const p = await open({ title: true, w: 1366, h: 768 });
    await p.eval(() => mmr.step(100)); const [x, y] = await p.eval(() => mmr.app.scenes.title.moonAt);
    await p.eval(([x, y]) => { const e = document.elementFromPoint(x * innerWidth, y * innerHeight); window.covered = !!e.closest('.btn');
      e.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: x * innerWidth, clientY: y * innerHeight })); }, [x, y]);
    check(await p.eval(() => !window.covered && mmr.save().eggs.moon === 1), 'луну не потрогать');
    const r = await p.eval(async () => {
      mmr.ui.clear(); mmr.talk.auto = o => Math.max(0, o.findIndex(t => t.includes('Запустить часы'))); await mmr.goto('story', {
        fresh: true });
      const s = mmr.save().story; Object.assign(s.flags, { woke: 1, note: 1, sawDed: 1, tik: 1, catFound: 1 }); mmr.story.go('town',
        'home', true);
      const w = mmr.story.world; await mmr.story.run(w.npcs.find(n => n.id === 'nyura').talk); const crowbar = !!s.items.crowbar;
      Object.assign(s.flags, { tower: 1, dedDown: 1 }); s.gears = { a: 1, b: 1, c: 1 }; mmr.story.go('roof', 'in', true);
      await mmr.story.run(mmr.story.world.uses.find(u => u.label.includes('механизм')).fn); return { crowbar, scene: mmr.app.name,
        gone: !mmr.save().story, end: mmr.save().endings.january }; });
    check(r.crowbar, 'Нюра снова просит искать найденного кота'); check(r.scene === 'title' && r.gone && r.end === 1, JSON.stringify(r));
    await p.eval(() => mmr.step(10));
      await p.eval(() => [...document.querySelectorAll('.btn')].find(b => b.textContent.includes('Другая концовка')).click());
    await nap(300); const back = await p.eval(() => { mmr.step(5); return [mmr.app.name, mmr.save().story?.place, !!mmr.save()
      .story?.flags.dedDown]; });
    check(back[0] === 'story' && back[1] === 'roof' && back[2], `к выбору не вернуться: ${back}`);
  },
  async 'пройдено руками: дверь не меняет оружие в руках, из подвала не выходишь прямо в руки соседу, цель ведёт к боссу'({ open, check }) {
    const p = await begin(open), r = await p.eval(async () => {
      const out = {}, s = mmr.save().story; Object.assign(s.flags, { woke: 1, note: 1, sawDed: 1, tik: 1, mine: 1, cellar: 1, l1: 1,
        l2: 1, l3: 1 }); s.items = { crowbar: 1, key: 1 };
      mmr.story.go('town', 'home', true); const h = mmr.story.world.me; h.take('icicle'); h.take('garland'); h.pickSlot(1);
        await mmr.story.travel('forest', 'west');
      out.arm = mmr.story.world.me.arms.kind; mmr.story.go('house', 'cellar', true); mmr.step(3); const n = mmr.story.world.nb,
        me = mmr.story.world.me; out.gap = me.x - n.x;
      for (let i = 0; i < 90; i++) mmr.step(1); out.place = s.place; mmr.story.go('archive', 'in', true); mmr.step(3);
        out.goal = mmr.story.goalText();
      s.gears = { a: 1 }; mmr.story.go('mine', 'in', true); mmr.step(3); out.mine = mmr.story.goalText(); return out; });
    check(r.arm === 'icicle', `после двери в руках ${r.arm}`); check(r.gap > 400 && r.place === 'house',
      `сосед в ${r.gap} px от выхода из подвала, место ${r.place}`);
    check(r.goal.startsWith('→') && /архивариуса/.test(r.goal), r.goal); check(/на дно/.test(r.mine), r.mine);
  },
};
