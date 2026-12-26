/** Runs in the page: small hands for the story tests. Everything goes through the same action key a person presses. */
export const hands = `(() => {
  const line = new MessageChannel(), waiting = []; line.port1.onmessage = () => waiting.shift()?.();
  const rest = () => new Promise(ok => { waiting.push(ok); line.port2.postMessage(0); });
  const T = window.T = {
    want: 0, picks: {},
    async settle(n = 400) { for (let i = 0; i < n; i++) { await rest(); if (!mmr.story.running && !mmr.story.moving && !mmr.talk.busy) {
      await rest(); if (!mmr.story.running) return; } mmr.step(1); } throw new Error('сцена не закончилась: ' + mmr.talk.log.slice(-2)
      .join(' / ')); },
    async begin() { mmr.ui.clear(); mmr.talk.onLine = () => mmr.draw(); mmr.talk.auto = (o, who, text) => { for (const [k,
      v] of Object.entries(T.picks)) {
      const i = o.findIndex(t => t.includes(k)); if (i >= 0 && v) return i; } return 0; }; await mmr.goto('story', { fresh: true });
      mmr.step(5); },
    get w() { return mmr.story.world; },
    get s() { return mmr.save().story; },
    find(label) { const w = T.w, n = w.npcs.find(q => q.id === label && q.talk && !q.away); if (n) return { x: n.x, y: n.y, fn: n.talk };
      return w.uses.find(u => !u.off && (!u.if || u.if()) && u.label.includes(label)); },
    async use(label) {
      const u = T.find(label), h = T.w.me;
      if (!u) throw new Error('в месте «' + T.s.place + '» нет действия «' + label + '». Есть: ' + T.w.uses.map(q => q.label).join(', '));
      Object.assign(h, { x: u.x, y: u.y - 1, vx: 0, vy: 0, climb: null, hidden: null, inv: 1 });
      mmr.step(5);
      if (T.w.near?.fn !== u.fn) { h.x = u.x + 9; mmr.step(2); }
      if (T.w.near?.fn !== u.fn) throw new Error('«' + label + '» не предлагается, вместо него «' + T.w.near?.label + '»');
      mmr.draw();
      mmr.input.tap('use');
      mmr.step(1);
      await T.settle();
    },
    async boss() {
      const w = T.w, z = w.level.zones.find(q => q.w && q.h === w.level.h), b = w.bosses[0];
      Object.assign(w.me, { x: z.x + 20, y: w.level.arena.floor, vx: 0, vy: 0 });
      mmr.step(3);
      await T.settle();
      if (!b.shown) throw new Error('бой не начался');
      for (const f of [...w.foes]) if (f.barren) w.kill(f, {});
      mmr.step(5);
      b.go('idle'); b.gone = false;
      for (let i = 0; i < 9 && !b.dead; i++) { for (const f of [...w.foes]) if (f.barren && f.kind === 'book') w.kill(f, {});
        w.me.inv = 1; b.strike(400, { sharp: true }); mmr.step(2); }
      if (!b.dead) throw new Error('босс не побеждён');
      for (let i = 0; i < 200 && !mmr.story.running; i++) { w.me.inv = 1; mmr.step(1); }
      await T.settle(2000);
    },
  };
  return true;
})()`;
/** The common road of the story up to the roof. With \`all\` every memory is found on the way. */
export const road = `(async all => {
  await T.begin();
  await T.use('выключить будильник'); await T.use('прочитать записку');
  if (all) { await T.use('ковёр'); await T.use('ковёр'); if (!T.s.memory.photo) throw new Error('нет фото'); }
  await T.use('выйти на улицу'); await T.use('tik'); await T.use('nyura'); await T.use('tolik');
  if (!T.s.arms.length && !T.w.me.slots[1]) throw new Error('часовщик не дал оружие');
  if (all) { await T.use('поднять газету'); }
  await T.use('идти в лес'); await T.use('снять термосумку'); await T.use('спуститься в пещеру');
  if (all) await T.use('рисунок мелом');
  await T.use('floppa'); await T.use('выбраться в лес'); await T.use('войти в архив'); await T.boss();
  if (!T.s.gears.a) throw new Error('нет первой шестерни');
  await T.use('выйти в лес'); await T.use('вернуться в город'); await T.use('nyura'); await T.use('tolik');
  if (!T.s.items.crowbar || !T.s.items.key) throw new Error('нет лома или ключа');
  await T.use('осмотреть доски'); await T.use('спуститься в шахту');
  if (all) {
    const wall = T.w.level.solids.find(q => q.crack); T.w.me.x = wall.x - 90; T.w.me.y = 580; mmr.step(2);
    T.w.me.take('salute'); T.w.shot({ kind: 'salute', team: 'hero', owner: T.w.me, x: wall.x - 60, y: 520, vx: 360, vy: 0, g: 0, r: 6,
      dmg: 60, blast: 62, breaks: true, life: 2 }); mmr.step(40);
    if (!wall.off) throw new Error('салют не сломал стену');
    await T.use('войти в серверную'); await T.boss(); if (!T.s.memory.log) throw new Error('нет лога'); await T.use('обратно в шахту');
  }
  await T.use('войти в логово'); await T.boss(); if (!T.s.gears.b) throw new Error('нет второй шестерни');
  await T.use('обратно в шахту'); await T.use('подняться в город'); await T.use('открыть ключом');
  if (all) await T.use('прочитать письмо');
  await T.use('порыться в комоде');
  for (let i = 0; i < 4; i++) { T.w.nb.away = true; T.w.noise = () => {}; await T.use('подвал'); if (T.s.place === 'cellar') break; }
  if (T.s.place !== 'cellar') throw new Error('подвал не открылся');
  await T.use('snegur'); if (!T.s.gears.c) throw new Error('нет третьей шестерни');
  await T.use('наверх'); T.w.nb.away = true; await T.use('выйти на улицу'); await T.use('tik'); await T.use('вставить шестерни');
    await T.use('выйти на крышу');
  return { day: T.s.day, memories: Object.keys(T.s.memory).length };
})`;
