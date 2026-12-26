const DOORS = { door: ['door', 'дверь ключом'], attic: ['attic', 'чердачное окно'], hole: ['hole', 'угольный люк'] };
const way = id => async ({ open, check, note }) => {
  const p = await open();
  const r = await p.eval(async spot => {
    const rest = () => new Promise(ok => setTimeout(ok, 0));
    mmr.ui.clear(); mmr.talk.auto = () => 0;
    await mmr.goto('story', { fresh: true });
    const s = mmr.save().story;
    Object.assign(s.flags, { woke: 1, note: 1, tik: 1, hole: 1, houseTip: 1 }); Object.assign(s.items, { crowbar: 1, key: 1 });
    const out = { tries: 0, caught: [], chases: 0, hid: 0, time: 0 };
    const old = mmr.story.caught; mmr.story.caught = function caught(n, why) { out.caught.push(why); return old.call(this, n, why); };
    for (; out.tries < 7 && s.place !== 'cellar';) {
      out.tries++;
      mmr.seed(30 + out.tries * 7);
      s.today = {}; mmr.story.go('house', spot);
      const w = mmr.story.world, h = w.me; let was = '';
      const route = [...(s.items.padlock || s.flags.l2 ? [] : [[520, 1]]), [1094, 0]];
      h.brain = ww => mmr.bots.sneak(ww, route);
      for (let t = 0; t < 60 * 170 && mmr.story.world === w; t++) {
        mmr.step(1); out.time += 1 / 60;
        if (w.nb.st === 'chase' && was !== 'chase') out.chases++;
        was = w.nb.st; if (h.hidden) out.hid++;
        const u = w.near;
        if (u && !h.hidden && h.onGround && (u.label.includes('комод') || (u.label.includes('подвал') && (s.items.padlock
          || s.flags.l2)))) { mmr.input.tap('use'); mmr.step(1); for (let i = 0; i < 40 && (mmr.story.running || mmr.story.moving); i++) {
          await rest(); } if (u.label.includes('комод') && route[0]?.[1] === 1) route.shift(); }
        if (t % 40 === 0) await rest();
      }
      await rest();
    }
    return { ...out, place: s.place, traps: s.nb.traps.length, bell: s.nb.bell };
  }, DOORS[id][0]);
  check(r.place === 'cellar', `не дошёл: ${JSON.stringify(r)}`);
  note(`${DOORS[id][1]}: попыток ${r.tries}, погонь ${r.chases}, в шкафу ${Math.round(r.hid / 60)} с, поймали: ` +
    `${r.caught.join('; ') || 'ни разу'}, всего ${Math.round(r.time)} с`);
};
export default {
  'дом пройден через дверь': way('door'),
  'дом пройден через чердак': way('attic'),
  'дом пройден через угольный люк': way('hole'),
  async 'сосед ловит, ставит капкан и учится, игрок узнаёт причину'({ open, check, note }) {
    const p = await open();
    const r = await p.eval(async () => {
      const rest = () => new Promise(ok => setTimeout(ok, 0)), why = [];
      mmr.ui.clear(); mmr.talk.auto = () => 0; await mmr.goto('story', { fresh: true });
      const s = mmr.save().story; Object.assign(s.flags, { woke: 1, note: 1, tik: 1, houseTip: 1 }); s.items.key = 1;
      const old = mmr.story.caught; mmr.story.caught = function caught(n, w) { why.push(w); return old.call(this, n, w); };
      for (let i = 0; i < 3; i++) { mmr.story.go('house', 'door'); const w = mmr.story.world, h = w.me;
        while (w.nb.task.id !== 'window') w.nb.next(); w.nb.x = 760; w.nb.y = 650;
        w.nb.dir = -1; h.x = 640; for (let t = 0; t < 900 && mmr.story.world === w; t++) { mmr.step(1); if (t % 20 === 0) await rest();
        } await rest(); }
      return { why, place: s.place, traps: s.nb.traps, bell: s.nb.bell, wary: s.nb.wary };
    });
    check(r.why.length === 3 && r.place === 'town' && r.traps.length > 0 && r.bell === 'door' && r.wary > 1, JSON.stringify(r));
    note(`причины: ${r.why.join('; ')}; капканов ${r.traps.length}, колокольчик на входе «${r.bell}»`);
  },
};
