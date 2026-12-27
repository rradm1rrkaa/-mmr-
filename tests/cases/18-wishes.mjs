/** What a real player asked for after the first evening with the game. */
const nap = ms => new Promise(ok => setTimeout(ok, ms));
const story = async (open, place, x, flags = {}) => { const p = await open(); await p.eval(async (place, x, flags) => {
  await mmr.goto('story', { fresh: true }); Object.assign(mmr.save().story.flags, { woke: 1, note: 1, sawDed: 1, tik: 1, ...flags });
  mmr.story.go(place, 'in', true); mmr.story.world.foes = []; mmr.story.world.me.x = x; mmr.step(20); }, place, x, flags); return p; };
export default {
  async 'из хватайки и из mmr.exe герой выходит туда же, где стоял'({ open, check }) {
    const p = await story(open, 'town', 2110);
    await p.eval(() => mmr.story.claw()); await nap(150); await p.eval(() => mmr.step(40));
    check(await p.eval(() => mmr.app.name) === 'claw', 'хватайка не открылась');
    await p.eval(() => mmr.app.scenes.claw.exit()); await nap(150);
    const a = await p.eval(() => { mmr.step(5); return [mmr.app.name, mmr.save().story.place, Math.abs(mmr.story.world.me.x - 2110)]; });
    check(a[0] === 'story' && a[1] === 'town' && a[2] < 5, `после хватайки: ${a}`);
    await p.eval(() => { mmr.story.go('home', 'door', true); mmr.story.world.me.x = 338; mmr.step(5); mmr.story.runnerInside(); });
      await nap(150);
    await p.eval(() => mmr.app.scenes.runner.exit()); await nap(150);
    const b = await p.eval(() => { mmr.step(5); return [mmr.app.name, mmr.save().story.place, Math.abs(mmr.story.world.me.x - 338)]; });
    check(b[0] === 'story' && b[1] === 'home' && b[2] < 5, `после mmr.exe: ${b}`);
  },
  async 'после смерти вещи видны и дома, ноутбук в руках'({ open, check }) {
    const p = await story(open, 'forest', 600);
    const r = await p.eval(() => { mmr.story.newDay(); mmr.step(20); mmr.draw(); const h = mmr.story.world.me,
      a = document.querySelector('.hud-arms');
      let hand = 0; const old = h.drawArm; h.drawArm = function d(...q) { hand++; return old.apply(this, q); }; mmr.draw();
      return { place: mmr.save().story.place, shown: !a.hidden && a.offsetWidth > 0, slots: a.children.length, hand, arm: h.arms.kind }; });
    check(r.place === 'home' && r.shown && r.slots === 4 && r.hand > 0 && r.arm === 'java', JSON.stringify(r));
  },
  async 'с пустыми руками можно ходить, бежится быстрее, выстрел достаёт оружие'({ open, check, note }) {
    const p = await story(open, 'town', 1700);
    const r = await p.eval(async () => { const h = () => mmr.story.world.me, out = { full: h().speed }; mmr.input.tap('hands');
      mmr.step(1); out.bare = h().speed; mmr.draw();
      let hand = 0; const me = h(), old = me.drawArm; me.drawArm = function d(...q) { hand++; return old.apply(this, q); }; mmr.draw();
        out.hand = hand;
      await mmr.story.travel('forest', 'west'); mmr.step(3); out.door = h().bare; const ammo = h().slots[0].ammo; mmr.input.set('fire',
        true); mmr.step(2); mmr.input.set('fire', false);
      out.shot = !h().bare && h().slots[0].ammo < ammo; mmr.input.tap('swap'); mmr.step(1); out.wheel = h().bare; mmr.input.tap('w1');
        mmr.step(1); out.back = !h().bare; return out; });
    check(r.bare > r.full * 1.1 && r.hand === 0 && r.door && r.shot && r.wheel && r.back, JSON.stringify(r));
    note(`скорость ${Math.round(r.full)}, с пустыми руками ${Math.round(r.bare)}`);
  },
};
