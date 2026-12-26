/** Small rules of movement and fair fights that a player feels at once and a bot can miss. */
const IDLE = '({ left: 0, right: 0, up: 0, down: 0, jump: 0, jumpHeld: 0, dash: 0, use: 0, fire: 0, slot: -1, wheel: 0, aim: null })';
const stand = async (open, place, x, y) => {
  const p = await open();
  await p.eval(async (place, x, y) => {
    await mmr.goto('story', { fresh: true });
    Object.assign(mmr.save().story.flags, { woke: 1, note: 1, mine: 1, sawDed: 1, tik: 1, tower: 1 });
    mmr.story.go(place, 'in', true);
    const w = mmr.story.world, h = w.me; w.foes = []; h.x = x; h.y = y; mmr.step(10);
  }, place, x, y);
  await p.eval(`window.set = c => { mmr.story.world.me.brain = () => ({ ...${IDLE}, ...c }); }`);
  return p;
};
export default {
  async 'после рывка герой лезет на лестницу и поворачивается за прицелом'({ open, check }) {
    const p = await stand(open, 'mine', 1000, 860), r = await p.eval(() => {
      const h = mmr.story.world.me;
      set({ dash: 1, right: 1 }); mmr.step(1); set({}); mmr.step(30);
      h.x = 1065; const y = h.y; set({ up: 1 }); mmr.step(60); const climbed = y - h.y;
      set({}); h.climb = null; mmr.step(60); set({ aim: { x: -1, y: 0 } }); mmr.step(5);
      return { climbed, dir: h.dir };
    });
    check(r.climbed > 60, `после рывка поднялся только на ${r.climbed}`);
    check(r.dir === -1, 'после рывка не поворачивается за прицелом');
  },
  async 'рывок не съедает прыжок, рывок и прыжок помнят слишком раннее нажатие'({ open, check, note }) {
    const p = await stand(open, 'mine', 300, 860), r = await p.eval(() => {
      const h = mmr.story.world.me, rise = [];
      for (let k = 1; k < 10; k++) {
        h.x = 300; h.y = 860; h.dashCd = 0; set({}); mmr.step(20); const y = h.y; let top = y;
        set({ dash: 1, right: 1 }); mmr.step(1); set({ right: 1 }); mmr.step(k); set({ jump: 1, jumpHeld: 1 }); mmr.step(1); set({
          jumpHeld: 1 });
        for (let i = 0; i < 50; i++) { mmr.step(1); top = Math.min(top, h.y); } rise.push(Math.round(y - top));
      }
      h.x = 300; h.y = 860; set({}); mmr.step(60); h.dashCd = 3 / 60; set({ dash: 1, right: 1 }); mmr.step(1); set({ right: 1 });
        mmr.step(4);
      return { rise, early: h.dashT > 0 };
    });
    check(Math.min(...r.rise) > 80, `прыжок из рывка: ${r.rise.join(', ')} px`); check(r.early,
      'рывок, нажатый за три кадра до готовности, пропал');
    note(`прыжок из рывка поднимает на ${Math.min(...r.rise)}–${Math.max(...r.rise)} px`);
  },
  async 'прыжок точно на голову не ранит героя'({ open, check, note }) {
    const p = await stand(open, 'forest', 1200, 700), r = await p.eval(() => {
      const w = mmr.story.world, h = w.me, out = {};
      for (const kind of ['snowball', 'penguin', 'crow', 'bat']) {
        let hurt = 0, n = 0;
        for (let up = 40; up <= 150; up += 5) for (const dx of [-7, 0, 7]) {
          w.foes = []; const y = w.level.groundAt(1200), f = w.spawn(kind, 1200, kind === 'crow' || kind === 'bat' ? y - 60 : y);
          if (kind === 'penguin') { f.st = 'slide'; f.h = 18; f.vx = 0; }
          const frozen = f.x; f.update = function u(ww, dt) { this.x = frozen; if (this.touches(h) && !this.stomped(ww, h, dt)) h.hurt(5,
            this.x, 'x', this); };
          Object.assign(h, { x: 1200 + dx, y: f.y - f.h - up, vx: 0, vy: 0, inv: 0, hp: h.maxHp, onGround: false, climb: null }); set({});
          for (let i = 0; i < 40 && !f.dead && f.hp === f.max && h.hp === h.maxHp; i++) mmr.step(1);
          n++; if (h.hp < h.maxHp) hurt++;
        }
        out[kind] = `${n - hurt} из ${n}`; if (hurt) out.bad = kind;
      }
      return out;
    });
    check(!r.bad, `ранит при прыжке сверху: ${JSON.stringify(r)}`); note(Object.entries(r).map(([k, v]) => `${k}: ${v}`).join(', '));
  },
  async 'боссы: невидимый дед не бьёт, из кольца звёзд есть выход, знак «!» не зависит от частоты кадров'({ open, check }) {
    const p = await stand(open, 'roof', 300, 400), r = await p.eval(() => {
      const w = mmr.story.world, h = w.me, b = w.bosses[0], out = { down: 0 };
      b.shown = true; b.go('idle'); b.gone = true; b.x = h.x; b.y = h.y; b.idle = () => {}; h.inv = 0; const hp = h.hp; mmr.step(20);
        out.ghost = hp - h.hp;
      b.gone = false; b.x = 800;
      for (let i = 0; i < 60; i++) { b.did = 0; b.t = 0.05; b.stop(w, 0.016, h); const a = b.ring.map(s => Math.atan2(Math.sin(s.a0),
        Math.cos(s.a0))).sort((x,
        y) => x - y); let best = 0, mid = 0; a.forEach((v, k) => { const n = k + 1 < a.length ? a[k + 1] : a[0] + Math.PI * 2;
          if (n - v > best) { best = n - v;
        mid = (n + v) / 2; } }); if (Math.sin(mid) > 0.35) out.down++; w.shots = []; }
      w.frozen = 0; w.mark(b, '!'); b.go('idle'); for (let i = 0; i < 12; i++) mmr.draw?.(); mmr.step(12); out.mark = b.markT; return out;
    });
    check(r.ghost === 0, `невидимый дед отнял ${r.ghost}`); check(r.down === 0, `просвет в пол: ${r.down} из 60`);
    check(Math.abs(r.mark - 0.4) < 0.03, `знак «!» живёт не по времени игры: ${r.mark}`);
  },
};
