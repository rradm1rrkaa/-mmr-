const tries = async (p, shift, n) => p.eval(async (shift, n) => {
  const c = mmr.app.scenes.claw, out = { held: 0, won: 0, slipped: 0, grips: [] };
  for (let i = 0; i < n; i++) {
    mmr.save().tokens = 5; c.fill();
    // A toy on top of the pile with nothing beside its upper half.
    const top = c.toys.filter(g => g.x > 45 && g.x < 185 && !c.toys.some(q => q !== g && q.y < g.y - 2 && Math.abs(q.x - g.x) < q.r + 12))
      .sort((a, b) => a.y - b.y)[0];
    c.press(); const goal = top.x + shift * top.r;
    for (let t = 0; t < 900 && !(Math.abs(c.x - goal) < 1 && Math.abs(c.vx) < 1 && Math.abs(c.a) < 0.012 && Math.abs(c.va) < 0.03); t++) {
      const d = goal - c.x; c.push = Math.abs(d) < 1 ? 0 : Math.sign(d); if (Math.abs(d) < 7) { c.push = 0;
      c.x += Math.sign(d) * Math.min(Math.abs(d), 0.3); } mmr.step(1); }
    c.push = 0; const wins = mmr.save().claw.wins;
    c.press();
    for (let t = 0; t < 1500 && c.st !== 'idle'; t++) mmr.step(1);
    out.grips.push(Math.round(c.grip * 100) / 100);
    if (mmr.save().claw.wins > wins) out.won++;
  }
  return out;
}, shift, n);
const open2 = async open => { const p = await open(); await p.eval(async () => { mmr.ui.clear(); await mmr.goto('claw', {
  back: 'title' }); mmr.step(5); }); return p; };
export default {
  async 'точный захват доносит не меньше 9 из 10, край соскальзывает'({ open, check, note }) {
    const p = await open2(open), good = await tries(p, 0, 10), edge = await tries(p, 0.72, 10);
    check(good.won >= 9, `по центру донёс ${good.won} из 10, хват ${good.grips}`);
    check(edge.won <= 1, `с краю донёс ${edge.won} из 10, хват ${edge.grips}`);
    note(`по центру ${good.won} из 10, с краю ${edge.won} из 10`);
  },
  async 'бесплатных призов нет, плата за нетронутую попытку возвращается'({ open, check }) {
    const p = await open2(open);
    const r = await p.eval(async () => {
      const c = mmr.app.scenes.claw, s = mmr.save(), wins = s.claw.wins, out = {};
      for (let k = 0; k < 5; k++) { c.fill(); mmr.step(1200); }
      out.free = s.claw.wins - wins;
      s.tokens = 2; c.press(); mmr.step(30); out.paid = s.tokens; await mmr.goto('title'); out.back = s.tokens;
      s.tokens = 0; s.gifts = 200; mmr.ui.clear(); await mmr.goto('claw'); c.press(); mmr.step(5); out.gifts = s.gifts;
        await mmr.goto('title'); out.giftsBack = s.gifts;
      s.gifts = 10; mmr.ui.clear(); await mmr.goto('claw'); c.press(); mmr.step(5); out.poor = c.st; await mmr.goto('title');
      return out;
    });
    check(r.free === 0 && r.paid === 1 && r.back === 2 && r.gifts === 20 && r.giftsBack === 200 && r.poor === 'idle', JSON.stringify(r));
  },
};
