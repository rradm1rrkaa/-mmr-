/**
 * A robot that plays the whole story on foot: no teleports, no invulnerability, real enemies and the same buttons a person presses.
 * It thinks with a ghost of the hero in a copy of the place: the search tries short moves with the real physics and keeps the best road.
 */
export const robot = `(async () => {
  const { Hero } = await import('./js/game/hero.js'), { firstStep } = await import('./js/story/state.js'), {
    ARMS } = await import('./js/data/stuff.js');
  const { bots } = await import('./js/game/bots.js');
  const line = new MessageChannel(), waiting = []; line.port1.onmessage = () => waiting.shift()?.();
  const rest = () => new Promise(ok => { waiting.push(ok); line.port2.postMessage(0); }), dt = 1 / 60;
  const IDLE = { left: 0, right: 0, up: 0, down: 0, jump: 0, jumpHeld: 1, dash: 0, use: 0, fire: 0, ult: 0, item: 0, slot: -1, wheel: 0,
    aim: null };
  const PLANS = [];
  for (const d of [-1, 1]) { for (const T of [0.07, 0.3, 1]) PLANS.push({ d, j: [], T }); for (const j of [[0], [0, 0.3], [0, 0.45],
    [0.12, 0.5]]) PLANS.push({ d, j, T: 1.25, land: 1 }); }
  PLANS.push({ d: 0, j: [0, 0.35], T: 1.2, land: 1 }, { d: 0, j: [], up: 1, T: 0.35 }, { d: 0, j: [], up: 1, T: 1 }, { d: 0, j: [],
    down: 1, T: 0.35 }, { d: 0, j: [], down: 1, T: 1 }, { d: 0, j: [0], down: 1, T: 0.6 });
  const WAIT = { d: 0, j: [], T: 0.4 };
  const ctl = (p, t) => ({ ...IDLE, left: p.d < 0 ? 1 : 0, right: p.d > 0 ? 1 : 0, up: p.up ? 1 : 0, down: p.down ? 1 : 0,
    jump: p.j.some(a => t >= a && t < a + dt) ? 1 : 0 });
  const R = window.R = { trace: [], log: [], deaths: 0, steps: 0, searches: 0, places: new Set(), caught: 0 };
  const st = () => mmr.story, S = () => mmr.save().story, W = () => st().world, over = () => mmr.app.name !== 'story';
  const step = n => { for (let i = 0; i < n && !over(); i++) { mmr.step(1); R.steps++; } };
  const settle = async () => { for (let i = 0; i < 3000; i++) { await rest(); if (over()) return; if (!st().running && !st().moving
    && !mmr.talk.busy) { await rest(); if (!st().running) return; } step(1); } throw new Error('сцена не закончилась'); };

  function ghost() {
    const w = W(), L = w.level, g = Object.create(Object.getPrototypeOf(w)), lvl = Object.create(L), none = () => {};
    lvl.plats = L.plats.map(p => ({ ...p }));
    Object.assign(g, { level: lvl, t: w.t, heroes: [], foes: [], bosses: [], shots: [], items: [], fx: [], bits: [], pops: [], timers: [],
      host: { hint: none, fail: none }, bag: {}, calm: true, peace: true, dust: '#fff', prints: [], sfx: none, puff: none, bit: none,
      pop: none, shake: none, stop: none, flash: none, print: none });
    const h = new Hero(g, w.me.id, { x: 0, y: 0 });
    h.pet = null; h.st = w.me.st;
    return { g, h };
  }
  /** Best-first search over short moves. Returns the list of moves or null. */
  function search(gx, gy, rx = 9, ry = 16) {
    R.searches++;
    const me = W().me, { g, h } = ghost(), moving = g.level.plats.some(p => p.path), seen = new Set(), open = [];
    const cost = n => n.c + 1.6 * (Math.abs(n.x - gx) / 150 + Math.abs(n.y - gy) / 105),
      close = n => Math.abs(n.x - gx) < 40 && Math.abs(n.y - gy) < 40,
      key = n => [close(n) ? Math.round(n.x / 4) + 'f' : Math.round(n.x / 13), Math.round(n.y / 9), n.climb ? 1 : 0,
        moving ? Math.round(n.t / 0.6) % 24 : 0].join();
    const push = n => { const k = key(n); if (seen.has(k)) return; seen.add(k); n.f = cost(n); let i = open.length; open.push(n);
      while (i > 0) { const p = (i - 1) >> 1; if (open[p].f <= open[i].f) break; [open[p], open[i]] = [open[i], open[p]]; i = p; } };
    const pop = () => { const top = open[0], last = open.pop(); if (open.length) { open[0] = last; let i = 0; for (;;) {
      let a = 2 * i + 1; if (a >= open.length) break; if (a + 1 < open.length && open[a + 1].f < open[a].f) a++;
      if (open[i].f <= open[a].f) break; [open[a], open[i]] = [open[i], open[a]]; i = a; } } return top; };
    push({ x: me.x, y: me.y, vx: 0, climb: me.climb, t: g.t, c: 0, from: null, p: null, ground: me.onGround });
    for (let n = 0; open.length && n < (moving ? 9000 : 4000); n++) {
      const q = pop();
      if (Math.abs(q.x - gx) < rx && Math.abs(q.y - gy) < ry && (q.ground || q.climb)) { const road = []; for (let k = q; k.p;
        k = k.from) road.unshift({ ...k.p, x: k.x, y: k.y, len: k.len }); return road; }
      for (const p of moving ? [...PLANS, WAIT] : PLANS) {
        g.t = q.t; g.movers(); g.movers();
        Object.assign(h, { x: q.x, y: q.y, vx: 0, vy: 0, climb: q.climb, onGround: !q.climb, coyote: q.climb ? 0 : 0.1, jumps: 1,
          buffer: 0, dashT: 0, crouch: false, drop: 0, h: 60, on: null, onPlat: true, gone: false, lock: 0, hidden: null, hp: 999,
          rising: false });
        if (!q.climb && moving) h.on = g.level.plats.find(k => k.path && Math.abs(k.y - q.y) < 3 && q.x > k.x - 8 && q.x < k.x + k.w + 8)
          || null;
        let t = 0, air = false, wet = false;
        for (; t < p.T; t += dt) { g.t += dt; g.movers(); h.update(dt, ctl(p, t)); if (!h.onGround && !h.climb) air = true; if (p.land
          && air && h.onGround && t > 0.2) break; if (g.level.zones.some(z => z.hurts && h.x > z.x - 6 && h.x < z.x + z.w + 6
            && h.y > z.y && h.y - 60 < z.y + z.h)) { wet = true; break; }
          if (h.y > g.level.h + 10) break; }
        // After every move the hero stands still for a moment, exactly as the robot will do.
        for (let k = 0; k < 9; k++) { g.t += dt; g.movers(); h.update(dt, IDLE); }
        if (h.y > g.level.h || !(h.onGround || h.climb) || wet) continue;
        push({ x: h.x, y: h.y, climb: h.climb, ground: h.onGround, t: g.t, c: q.c + t + 0.15, from: q, p, len: t });
      }
    }
    return null;
  }
  const alive = () => !over() && !W().me.gone;
  function threat(r = 240) {
    const w = W(), h = w.me;
    return w.foes.filter(f => !f.dead && !f.barren && Math.hypot(f.x - h.x, f.y - h.y) < (f.kind === 'mine' ? Math.min(r, 190) : r)
      && !(f.kind === 'bat' && f.st === 'idle' && Math.hypot(f.x - h.x, f.y - h.y) > 190) && w.clear(h.x, h.muzzleY, f.x, f.y - f.h / 2))
      .sort((a, b) => Math.hypot(a.x - h.x, a.y - h.y) - Math.hypot(b.x - h.x, b.y - h.y))[0];
  }
  /** Ordinary fights: the bot of the game decides, this part watches the clock and the ammunition. False means "better run past". */
  async function fight() {
    const w = W(), h = w.me;
    let won = false;
    for (let t = 0; t < 60 * 7 && W() === w && alive(); t++) {
      const f = threat(300);
      if (!f) { won = true; break; }
      if (h.arms.ammo <= 0 && !h.slots[1] && !h.slots[2]) break;
      h.brain = () => bots.scout(w, f);
      step(1);
      if (t % 60 === 0) await rest();
    }
    if (W() === w) h.brain = () => IDLE;
    return won;
  }
  /** Goes to a point on foot. False when the place has changed on the way (a door, a defeat, a new day). */
  async function go(x, y, rx, ry) {
    const w = W(), h = w.me;
    let hurry = 0;
    const note = t => { R.trace.push(t); if (R.trace.length > 14) R.trace.shift(); };
    for (let tries = 0; tries < 90; tries++) {
      if (W() !== w || !alive()) { if (!over() && W().me.gone) step(5); await settle(); return false; }
      if (Math.abs(h.x - x) < (rx || 9) + 3 && Math.abs(h.y - y) < (ry || 16) && (h.onGround || h.climb)) { h.brain = () => IDLE; step(4);
        return true; }
      if (hurry > 0) hurry--; else if (!h.climb && threat()) { if (!await fight()) hurry = 3; if (W() !== w) continue; }
      // Knocked off a ladder: grab it again, as anybody would.
      const back = !h.onGround && !h.climb && w.ladderAt(h.x, h.y - 22) && y < h.y - 30;
      h.brain = () => back ? { ...IDLE, up: 1 } : IDLE; step(h.onGround || h.climb ? 6 : back ? 8 : 30);
      if (W() !== w || !alive()) continue;
      let road = search(x, y, rx, ry);
      // Too far to see the whole way: walk towards it first.
      if (!road && Math.abs(x - h.x) > 300) road = search(h.x + Math.sign(x - h.x) * 400, h.y, 60, 900);
      await rest();
      note([Math.round(h.x), Math.round(h.y), road ? 'шагов ' + road.length : 'нет пути', 'снарядов ' + h.arms.ammo, threat()?.kind
        || 'тихо'].join(' '));
      if (!road) { R.lost = (R.lost || 0) + 1; if (tries > 60) throw new Error('не вижу дороги в месте ' + S()
        .place + ' от ' + Math.round(h.x) + ',' + Math.round(h.y) + ' к ' + Math.round(x) + ',' + Math.round(y)); h.brain = () => ({
        ...IDLE, [tries % 2 ? 'left' : 'right']: 1, jump: tries % 3 === 0 ? 1 : 0 }); step(24); continue; }
      for (const p of road) {
        const n = Math.max(1, Math.round(p.len / dt));
        for (let i = 0; i < n && W() === w && alive(); i++) { const c = ctl(p, i * dt); h.brain = () => c; step(1); }
        if (W() !== w || !alive()) break;
        h.brain = () => IDLE; step(9);
        if (W() !== w || !alive() || Math.abs(h.x - p.x) > 22 || Math.abs(h.y - p.y) > 16 || (!h.climb && !hurry && threat(170))) break;
      }
      await rest();
    }
    throw new Error('не дошёл в месте ' + S()
      .place + ' до ' + Math.round(x) + ',' + Math.round(y) + ', стою на ' + Math.round(h.x) + ',' + Math.round(h.y));
  }
  const find = label => { const w = W(), n = w.npcs.find(q => q.id === label && q.talk && !q.away); return n ? { x: n.x, y: n.y,
    fn: n.talk } : w.uses.find(u => !u.off && (!u.if || u.if()) && u.label.includes(label)); };
  async function press(fn) {
    const w = W();
    for (let i = 0; i < 6 && w.near?.fn !== fn; i++) { const c = { ...IDLE, [i % 2 ? 'left' : 'right']: 1 }; w.me.brain = () => c;
      step(2 + i); w.me.brain = () => IDLE; step(6); }
    if (w.near?.fn !== fn) return false;
    mmr.input.tap('use'); step(1); await settle(); return true;
  }
  async function act(label) {
    const u = find(label);
    if (!u) throw new Error('в месте ' + S().place + ' нет «' + label + '»: ' + W().uses.map(q => q.label).join(', '));
    if (u.off) return;
    if (await go(u.x, u.y, 8, 18)) await press(u.fn);
  }
  async function boss() {
    const w = W(), z = w.level.zones.find(q => q.h === w.level.h), b = w.bosses[0];
    if (!b || b.dead) { step(10); await settle(); return; }
    if (!b.shown) { if (!await go(z.x + 40, w.level.arena.floor, 30, 20)) return; await settle(); step(3); await settle(); }
    if (W() !== w || !b.shown) return;
    const h = w.me; h.brain = q => bots.fighter(q);
    for (let t = 0; t < 60 * 300 && W() === w && !b.dead && alive(); t++) { step(1); if (t % 120 === 0) await rest(); }
    if (W() === w) h.brain = () => ({ ...IDLE });
    for (let i = 0; i < 400 && !st().running && W() === w && !over(); i++) { step(1); if (i % 20 === 0) await rest(); }
    await settle();
  }
  async function sneak(points, label) {
    const w = W(), h = w.me, way = points.map(p => [...p]);
    h.brain = q => bots.sneak(q, way);
    for (let t = 0; t < 60 * 260 && W() === w && !over(); t++) {
      step(1);
      if (t % 60 === 0) await rest();
      const u = w.near;
      if (u && !h.hidden && h.onGround && u.label.includes(label) && Math.abs(h.x - points.at(-1)[0]) < 24) { h.brain = () => IDLE;
        step(6); if (w.near?.fn !== u.fn) { h.brain = q => bots.sneak(q, way); continue; } mmr.input.tap('use'); step(1); await settle();
        return; }
    }
    await settle();
  }
  async function crack() {
    const h = W().me;
    if (!h.slots.some(s => s?.kind === 'salute')) {
      const i = W().items.find(q => q.kind === 'arm' && q.id === 'salute');
      if (!i) { S().today = { gun: 1, fruit: 1 }; mmr.story.newDay(); await settle(); return; }
      if (!await go(i.x, 860, 10, 14)) return;
      if (W().near?.arm) { mmr.input.tap('use'); step(1); await settle(); }
      return;
    }
    if (!await go(1950, 580, 14, 14)) return;
    const w = W(), n = h.slots.findIndex(s => s?.kind === 'salute');
    for (let t = 0; t < 420 && !S().flags.crack && W() === w; t++) { h.brain = () => ({ ...IDLE, slot: n, fire: 1, aim: { x: 1, y: 0 },
      keepAim: true }); step(1); }
    h.brain = () => IDLE; step(20); await settle();
  }
  /** The next errand, decided by the state of the story, so a defeat or a new day changes nothing in the plan. */
  function errand(all) {
    const s = S(), f = s.flags, i = s.items, g = s.gears, m = s.memory;
    if (!f.woke) return ['home', 'будильник']; if (!f.note) return ['home', 'записку'];
    if (all && !m.photo) return ['home', 'ковёр'];
    if (!f.tik) return ['town', 'tik']; if (!f.nyura) return ['town', 'nyura']; if (!f.tolik) return ['town', 'tolik'];
    if (!s.today.gun && s.place === 'town') return ['town', 'tik'];
    if (all && !m.paper) return ['town', 'поднять газету'];
    if (!i.bag && !i.key) return ['forest', 'снять термосумку'];
    if (all && !m.drawing) return ['cave', 'рисунок мелом']; if (!f.catFound) return ['cave', 'floppa'];
    if (!g.a) return ['archive', boss];
    if (!i.crowbar) return ['town', 'nyura']; if (!i.key) return ['town', 'tolik']; if (!f.mine) return ['town', 'осмотреть доски'];
    if (all && !m.log) return f.crack ? ['server', boss] : ['mine', crack];
    if (!g.b) return ['lair', boss];
    if (all && !m.letter) return ['house', () => sneak([[1000, 2]], 'письмо')];
    if (!g.c) return f.cellar && s.place === 'cellar' ? ['cellar', 'snegur'] : ['house', () => (!i.padlock && !f.l2 ? sneak([[520, 1]],
      'комод') : sneak([[1094, 0]], 'подвал'))];
    return ['roof', f.dedDown ? 'механизм' : boss];
  }
  /** What a person would get per minute: moves are 1.7 times slower than the robot's, every line is read for four seconds. */
  const income = ([g, m, boxes]) => {
    const s = mmr.save(), lines = mmr.talk.log.filter(t => t[0] !== '>').length, min = R.steps / 3600 * 1.7 + lines * 4 / 60;
    return { human: Math.round(min), gifts: Math.round((s.gifts - g + (s.box - boxes) * 330) / min),
      mmr: Math.round((s.earned - m) / min) };
  };
  R.search = search;
  R.play = async all => {
    const K = await import('./js/data/calendar.js');
    let day = 20000; while (K.isSnowDay(day)) day++; K.clock.fake = day; // an ordinary day: no double gifts
    await mmr.goto('story', { fresh: true });
    const purse = [mmr.save().gifts, mmr.save().earned, mmr.save().box];
    mmr.talk.log.length = 0;
    const fall = mmr.story.onDeath; mmr.story.onDeath = function d(h, why) { R.log.push('ПОРАЖЕНИЕ ' + S()
      .place + ' ' + Math.round(h.x) + ',' + Math.round(h.y) + ': ' + why); return fall.call(this, h, why); };
    const caught = mmr.story.caught; mmr.story.caught = function c(...a) { R.caught++; return caught.apply(this, a); };
    for (let n = 0; n < 400 && !over(); n++) {
      const s = S(), [place, what] = errand(all);
      R.places.add(s.place);
      const name = typeof what === 'string' ? what : what.name || 'дело';
      R.log.push(s.place + (place === s.place ? ' : ' + name : ' -> ' + place));
      if (R.steps > 60 * 60 * 75) throw new Error('слишком долго: ' + R.log.slice(-6).join(' | '));
      if (place !== s.place) {
        const hop = firstStep(s.place, place), d = Object.entries(W().level.doors).find(([, q]) => q.to[0] === hop);
        if (s.place === 'house') { await sneak(d ? [[610, 0]] : [[1094, 0]], d ? 'выйти на улицу' : 'подвал'); continue; }
        if (!d) throw new Error('нет двери из ' + s.place + ' в ' + hop);
        const u = W().uses.find(q => q.door && Math.abs(q.x - d[1].x) < 2 && Math.abs(q.y - d[1].y) < 2 && (!q.if || q.if()));
        if (!u) throw new Error('дверь из ' + s.place + ' в ' + hop + ' не предлагается');
        if (await go(u.x, u.y, 8, 18)) await press(u.fn);
      } else if (typeof what === 'function') await what(); else await act(what);
    }
    for (let i = 0; i < 900 && !Object.keys(mmr.save().endings).length; i++) { await rest(); mmr.step(1); }
    const falls = R.log.filter(t => t.startsWith('ПОРАЖЕНИЕ')).map(t => t.slice(10));
    return { scene: mmr.app.name, last: R.log.slice(-5), minutes: Math.round(R.steps / 3600), ...income(purse), falls, deaths: mmr.save()
      .stats.deaths,
      caught: R.caught, places: R.places.size,
      searches: R.searches, endings: mmr.save().endings, arms: Object.keys(ARMS).length };
  };
  return true;
})()`;
