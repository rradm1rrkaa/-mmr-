/** Floods every place with real hero physics: from each standing point it tries every kind of move and marks where the hero has been. */
const flood = async ([place, spot, extra]) => {
  mmr.ui.clear(); mmr.talk.auto = () => 0;
  await mmr.goto('story', { fresh: true });
  const s = mmr.save().story;
  Object.assign(s.flags, { woke: 1, note: 1, tik: 1, sawDed: 1, tower: 1, ...extra?.flags }); Object.assign(s.items, extra?.items || {});
    s.gears = { a: 1, b: 1, c: 1 }; s.memory = {};
  mmr.story.go(place, spot, true);
  const w = mmr.story.world, h = w.me, L = w.level, dt = 1 / 60, seen = new Set(), been = new Set(), queue = [];
  w.foes = []; w.bosses = []; w.noise = () => {}; if (w.nb) w.nb.away = true; w.sfx = () => {}; w.puff = () => {}; w.print = () => {};
    w.zones = [];
    w.calm = true; h.st.dash = 1; h.pet = null;
  const items = w.items.filter(i => !i.deco && !i.fall), targets = [...items.map(i => ({ n: `${i.kind} ${i.id}`, x: i.x, y: i.y,
    r: 40 })), ...w.uses.filter(u => !u.if || u.if()).map(u => ({ n: u.label, x: u.x, y: u.y, r: Math.max(26, u.r) })),
    ...w.npcs.filter(n => n.talk).map(n => ({ n: n.id, x: n.x, y: n.y, r: 50 }))];
  const idle = { left: 0, right: 0, up: 0, down: 0, jump: 0, jumpHeld: 1, dash: 0, use: 0, fire: 0, slot: -1, wheel: 0, aim: null };
  const plans = [];
  for (const d of [-1, 1]) for (const j of [[], [0], [0, 0.3], [0, 0.45], [0.12, 0.5]]) plans.push({ d, j, T: j.length ? 1.25 : 0.3 });
  plans.push({ d: 0, j: [0, 0.35], T: 1.2 }, { up: 1, T: 0.7 }, { down: 1, T: 0.7 }, { drop: 1, T: 0.6 });
  const push = () => { const k = `${Math.round(h.x / 22)},${Math.round(h.y / 10)},${h.climb ? 1 : 0}`; if (!seen.has(k)) { seen.add(k);
    queue.push([h.x, h.y, h.climb, w.t]); } };
  w.t = 0; mmr.step(20); push();
  for (let n = 0; queue.length && n < 1500; n++) {
    const [x, y, climb, t0] = queue.shift();
    for (const p of plans) {
      w.t = t0; w.movers(); w.movers();
      Object.assign(h, { x, y, vx: 0, vy: 0, climb, onGround: !climb, coyote: 0.1, jumps: 1, buffer: 0, dashT: 0, crouch: false, drop: 0,
        h: 60, on: null, onPlat: true, gone: false, lock: 0, hidden: null, hp: 999 });
      for (let t = 0; t < p.T; t += dt) {
        const c = { ...idle, left: p.d < 0 ? 1 : 0, right: p.d > 0 ? 1 : 0, up: p.up ? 1 : 0, down: p.down || p.drop ? 1 : 0,
          jump: p.j?.some(a => t >= a && t < a + dt) || (p.drop && t < dt) ? 1 : 0 };
        w.t += dt; w.movers(); h.update(dt, c);
        been.add(`${Math.round(h.x / 14)},${Math.round((h.y - 26) / 14)}`);
        if (h.y > L.h + 20) break;
      }
      if ((h.onGround || h.climb) && h.y < L.h) push();
    }
    if (n % 60 === 0) await new Promise(ok => setTimeout(ok, 0));
  }
  const lost = targets.filter(t => { const R = Math.ceil(t.r / 14), X = Math.round(t.x / 14); for (const dy of [0, -26, 14]) {
    const Y = Math.round((t.y + dy) / 14); for (let i = -R; i <= R; i++) for (let j = -2; j <= 2;
    j++) if (been.has(`${X + i},${Y + j}`)) return false; } return true; });
  return { place, nodes: seen.size, targets: targets.length, lost: lost.map(t => `${t.n} (${Math.round(t.x)}, ${Math.round(t.y)})`) };
};
const group = (...list) => async ({ open, check, note }) => {
  const p = await open(), out = [];
  for (const a of list) { const r = await p.eval(flood, a); out.push(`${r.place}: ${r.targets - r.lost.length} из ${r.targets}`);
    check(!r.lost.length, `${r.place}: недоступно ${r.lost.join('; ')}`); }
  note(out.join(', '));
};
const keys = { items: { key: 1, crowbar: 1 }, flags: { hole: 1, crack: 1, mine: 1 } };
export default {
  'всё в городе и доме достижимо прыжками героя': group(['town', 'home', keys], ['home', 'bed'], ['gym', 'in']),
  'всё в лесу, пещере и архиве достижимо': group(['forest', 'west'], ['cave', 'in'], ['archive', 'in']),
  'всё в шахте, логове и серверной достижимо': group(['mine', 'in', keys], ['lair', 'in'], ['server', 'in']),
  'всё в доме соседа, подвале, башне и на крыше достижимо': group(['house', 'door'], ['cellar', 'in'], ['tower', 'in'], ['roof', 'in']),
};
