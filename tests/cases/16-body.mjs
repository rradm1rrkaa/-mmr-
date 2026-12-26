/** Small rules of movement that a player feels at once and a bot can miss. */
export default {
  'после рывка герой по-прежнему лезет на лестницу и поворачивается за прицелом'({ open, check }) {
    return open().then(async p => {
      const r = await p.eval(async () => {
        await mmr.goto('story', { fresh: true }); Object.assign(mmr.save().story.flags, { woke: 1, note: 1, mine: 1 });
        mmr.story.go('mine', 'in', true);
        const w = mmr.story.world, h = w.me; w.foes = []; h.x = 1000; h.y = 860; mmr.step(10);
        const set = c => { h.brain = () => ({ left: 0, right: 0, up: 0, down: 0, jump: 0, jumpHeld: 0, dash: 0, use: 0, fire: 0, slot: -1,
          wheel: 0, aim: null, ...c }); };
        set({ dash: 1, right: 1 }); mmr.step(1); set({}); mmr.step(30);
        h.x = 1065; const y = h.y; set({ up: 1 }); mmr.step(60); const climbed = y - h.y;
        set({}); h.climb = null; mmr.step(60); set({ aim: { x: -1, y: 0 } }); mmr.step(5);
        return { climbed, dir: h.dir };
      });
      check(r.climbed > 60, `после рывка поднялся только на ${r.climbed}`);
      check(r.dir === -1, 'после рывка не поворачивается за прицелом');
    });
  },
};
