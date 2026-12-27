export default {
  async 'урон оружия измерен на груше: у каждого своя роль, слабее снежков ничего нет'({ open, check, note }) {
    const p = await open();
    const r = await p.eval(async () => {
      const { ARMS } = await import('./js/data/stuff.js'), out = [];
      mmr.talk.auto = () => 0; mmr.save().hero = 'hoodie';
      await mmr.goto('story', { fresh: true }); Object.assign(mmr.save().story.flags, { woke: 1, note: 1, tik: 1, gym: 1 });
      for (const kind of Object.keys(ARMS).filter(k => k !== 'java')) {
        mmr.story.go('gym', 'in', true);
        const w = mmr.story.world, h = w.me, bag = w.bosses[0], near = kind === 'sparkler' ? 62 : 120;
        let sum = 0; bag.strike = d => { sum += d; }; w.free = false; h.x = bag.x - near; h.calm = true;
        if (kind === 'snow') h.slots[0].ammo = ARMS.snow.mag; else { h.take(kind); h.slots[h.cur].ammo = ARMS[kind].mag; }
        h.brain = () => ({ left: 0, right: 0, up: 0, down: 0, jump: 0, jumpHeld: 0, dash: 0, use: 0,
          fire: (kind === 'snow' ? h.slots[0].ammo : h.cur) > 0 ? 1 : 0, slot: -1, wheel: 0, aim: { x: 1, y: -0.06 } });
        let t = 0, shots = 0;
        while (t < 60 * 20 && (kind === 'snow' ? h.slots[0].ammo > 0 : h.cur > 0)) { h.x = bag.x - near; mmr.step(1); t++; }
        shots = t / 60; for (let i = 0; i < 150; i++) mmr.step(1);
        out.push({ kind, name: ARMS[kind].name, role: ARMS[kind].role, total: Math.round(sum), dps: Math.round(sum / shots) });
      }
      return out;
    });
    const base = r.find(a => a.kind === 'snow'), rest = r.filter(a => a !== base);
    note(r.map(a => `${a.name}: ${a.dps} в секунду, ${a.total} за магазин, ${a.role}`).join('\n    '));
    for (const a of rest) check(a.total >= base.total * 0.9 && a.dps >= base.dps * 0.9, `${a.name} слабее снежков`);
    check(Math.max(...rest.map(a => a.total)) / Math.min(...rest.map(a => a.total)) < 3.2, 'разброс урона больше чем втрое');
  },
};
