/** The heroes: who is in the game, what every signature move does to an enemy, what is seen and what is heard. */
const fight = async (p, id, place = 'lair') => p.eval(async (id, place) => {
  mmr.talk.auto = () => 0; mmr.ui.clear(); mmr.story.running = false; Object.assign(mmr.save(), { hero: id }); mmr.save().heroes[id] = 1;
  await mmr.goto('story', { fresh: true }); mmr.story.go(place, 'boss'); const w = mmr.story.world, h = w.me; h.x = w.level.arena.x0 + 60;
  (await import('./js/story/arena.js')).startFight(w, true); mmr.step(150); h.inv = 60; h.hp = h.maxHp; h.ultK = h.ult2K = 100; h.dir = 1;
  // The boss waits: what happens to him now is the work of the hero alone.
  const b = w.bosses[0]; b.go('idle'); b.idle = () => { b.vx = 0; }; b.x = h.x + 200; w.foes = []; w.supply = () => {};
  window.H = h; window.B = b; window.W = w;
  const A = await import('./js/core/audio.js'); A.audio.log = []; window.LOG = A.audio.log;
  return [b.x, b.hp];
}, id, place);
export default {
  async 'в игре только герои со спрайтами: старые покупки переходят к новым именам, остальное возвращается подарками'({ open, check }) {
    const p = await open({ title: 1, fresh: false });
    const r = await p.eval(async () => {
      const H = await import('./js/data/heroes.js'), S = await import('./js/core/save.js'), out = {};
      out.names = H.HERO_IDS.map(id => H.HEROES[id].name); out.png = H.HERO_IDS.every(id => H.HEROES[id].png);
      out.voices = H.HERO_IDS.every(id => Object.keys(H.VOICE.teacher).every(k => H.VOICE[id][k]));
      const old = heroes => S.unpack({ game: 'mmr.exe', save: { ...S.fresh(), gifts: 100, hero: 'madk1d', heroes } });
      const a = old({ teacher: 1, madk1d: 1, macan: 1, capybara: 1 }), b = old({ teacher: 1, madk1d: 1, hoodie: 1 });
      out.moved = [a.hero, !!a.heroes.hoodie, !!a.heroes.vest, a.gifts, Object.keys(a.heroes).length]; out.twice = b.gifts;
      return out;
    });
    check(r.names.join() === 'Данила,MACAN,madk1d,OG Buda,Наруто Удзумаки,Егор Крид,Акаши Сейджуро,Старый бог,Игорь Синяк,меллстрой,' +
      'Арима Кишо,Хромо меллстрой,Канеки Кен', `имена: ${r.names}`);
    check(r.png && r.voices, 'у кого-то нет спрайта или реплик');
    check(JSON.stringify(r.moved) === JSON.stringify(['hoodie', true, true, 580, 3]) && r.twice === 580, JSON.stringify(r));
  },
  async 'все кадры и звуки новых героев на месте, и обычные, и новогодние'({ open, check, note }) {
    const p = await open();
    const r = await p.eval(async () => {
      const { HEROES, HERO_IDS, skin } = await import('./js/data/heroes.js'), { sheet } = await import('./js/art/sheets.js'), bad = [];
      let n = 0;
      for (const id of HERO_IDS) for (const ny of [false, true]) for (const form of ['', HEROES[id].form].filter(q => q !== undefined)) {
        const s = sheet(skin(id, ny, form));
        await s.load().catch(e => bad.push(e.message));
        for (const f of Object.keys(s.art || {})) { n++; if (!s.head(f) || !s.get(f)) bad.push(`${s.id}/${f}`); }
      }
      for (const id of HERO_IDS) for (const k of ['sound', 'sound2']) if (HEROES[id][k]) {
        const q = await fetch(`sounds/${HEROES[id][k]}.mp3`);
        if (!q.ok) bad.push(HEROES[id][k]); }
      return { n, bad };
    });
    check(!r.bad.length, `не хватает: ${r.bad.slice(0, 6)}`);
    note(`проверено кадров: ${r.n}`);
  },
  async 'Наруто: расенган уносит босса до самой стены в ту сторону, куда брошен, моба тоже'({ open, check, note }) {
    const p = await open(), [x, hp] = await fight(p, 'naruto');
    const r = await p.eval(() => { H.ult(1); const pose = H.frame(); mmr.step(200); const wall = W.level.arena.x1, out = { pose, x: B.x,
      hp: B.hp, wall,
      say: LOG.filter(q => q === 'clip:naruto').length };
      // The other way: the hero is thrown from the right side of the arena.
      H.x = B.x - 30; B.x = H.x - 200; H.dir = -1; H.ultK = 100; H.ult(1); mmr.step(200); out.back = B.x; out.left = W.level.arena.x0;
      const f = W.spawn('gunner', H.x - 120, H.y, {}); f.hp = f.max = 900; H.ultK = 100; H.ult(1); mmr.step(150); out.mob = f.x; mmr.draw();
      return out; });
    check(r.pose.startsWith('ult_'), `поза: ${r.pose}`);
    check(r.x > r.wall - 80 && r.hp < hp, `босс ${x} → ${r.x}, стена ${r.wall}`);
    check(r.back < r.left + 80, `в другую сторону: ${r.back}, стена ${r.left}`);
    check(r.mob < r.left + 60, `моб остановился на ${r.mob}`);
    check(r.say === 1, `звук сыграл ${r.say} раз`);
    note(`босс улетел с ${Math.round(x)} до ${Math.round(r.x)}, урон ${Math.round(hp - r.hp)}`);
  },
  async 'Канеки и Арима: урон ×10, скорость ×5, у Канеки второе тело с кагуне, сквозь стены никто не проходит'({ open, check, note }) {
    const p = await open(), out = [];
    for (const id of ['kaneki', 'arima']) {
      await fight(p, id);
      const r = await p.eval(async () => {
        const run = () => { let v = 0; for (let i = 0; i < 40; i++) { H.update(1 / 60, { ...H.ctl, right: 1, left: 0, fire: 0,
          aim: null }); v = Math.max(v, Math.abs(H.vx)); } return v; };
        const o = { pow: H.pow, v: run(), look: H.body.id }; H.x = W.level.arena.x0 + 60; H.vx = 0; H.ultK = 100; H.ult(1); mmr.step(40);
        o.pow2 = H.pow; o.v2 = run(); o.look2 = H.body.id; o.x = H.x; o.wall = W.level.arena.x1; H.apply('pelmeni'); o.keep = H.pow;
        for (let i = 0; i < 90; i++) H.update(1 / 60, { ...H.ctl, right: 1, left: 0 }); o.far = H.x; const hp = B.hp; B.x = H.x - 60;
          mmr.step(40); o.near = hp - B.hp;
        o.said = LOG.filter(q => q.startsWith('clip:')); mmr.draw(); mmr.step(760); o.after = [H.pow, H.body.id]; return o; });
      check(Math.abs(r.pow2 / r.pow - 10) < 1e-6 && r.keep >= r.pow2, `${id}: урон ${r.pow} → ${r.pow2}, после пельменей ${r.keep}`);
      check(Math.abs(r.v2 / r.v - 5) < 0.05, `${id}: скорость ${r.v} → ${r.v2}`);
      check(r.look2 === (id === 'kaneki' ? 'kaneki_ghoul' : 'arima') && r.look === id, `${id}: ${r.look} → ${r.look2}`);
      check(r.far <= r.wall + 30, `${id} пробежал сквозь стену: ${r.far} при стене ${r.wall}`);
      check(r.near > 100, `${id}: рядом с ним безопасно, урон ${r.near}`);
      check(r.said.length === 1 && r.said[0] === `clip:${id}`, `${id}: звуки ${r.said}`);
      check(r.after[0] === r.pow && r.after[1] === id, `${id}: сила не кончилась: ${r.after}`);
      out.push(`${id}: ${Math.round(r.v)} → ${Math.round(r.v2)} точек в секунду`);
    }
    note(out.join(', '));
  },
  async 'Акаши: босс 3 секунды на коленях, 5 секунд неподвижен, перезарядка ровно 20 секунд'({ open, check, note }) {
    const p = await open();
    for (const place of ['archive', 'lair', 'server', 'roof']) {
      await fight(p, 'akashi', place);
      const r = await p.eval(() => { delete B.idle; H.x = Math.min(H.x, B.x - 100); H.ult(1); let knee = 0, held = 0, x = null, moved = 0;
        const t = W.t; let ready = 0;
        for (let i = 0; i < 60 * 24; i++) { H.inv = 9; mmr.step(1); if (B.knee > 0) knee++; if (B.held > 0) { held++; x ??= B.x;
          moved = Math.max(moved, Math.abs(B.x - x)); }
          if (!ready && H.ultK >= 100) ready = W.t - t; if (i === 90) mmr.draw(); }
        return { knee: knee / 60, held: held / 60, moved, ready, said: LOG.filter(q => q === 'clip:akashi').length }; });
      check(Math.abs(r.knee - 3) < 0.15 && Math.abs(r.held - 5) < 0.15, `${place}: на коленях ${r.knee} с, неподвижен ${r.held} с`);
      check(r.moved < 1, `${place}: сдвинулся на ${r.moved}`);
      check(Math.abs(r.ready - 20) < 0.4 && r.said === 1, `${place}: готово через ${r.ready} с, звук ${r.said}`);
    }
    note('все четыре босса');
  },
  async 'Старый бог жжёт взглядом понемногу, OG Buda бьёт сильнее среднего оружия двумя разными приёмами'({ open, check, note }) {
    const p = await open();
    await fight(p, 'oldgod');
    const g = await p.eval(() => { const hp = B.hp; H.ult(1); const at = []; for (let i = 0; i < 7; i++) { mmr.step(60); H.dir = 1;
      at.push(Math.round(hp - B.hp)); if (i === 2) mmr.draw(); }
      return { at, beams: H.beams().length, said: LOG.filter(q => q === 'clip:oldgod').length }; });
    check(g.at[1] > 0 && g.at[3] > g.at[1] && g.at[4] > g.at[3] && g.at[6] - g.at[5] < 12, `урон по секундам: ${g.at}`);
    check(g.said === 1, `голос Старого бога прозвучал ${g.said} раз`);
    await fight(p, 'ogbuda');
    const b = await p.eval(async () => { const { ARMS } = await import('./js/data/stuff.js'), avg = Object.values(ARMS).reduce((n,
      a) => n + a.dmg * (a.pellets || 1), 0) / Object.keys(ARMS).length;
      const hit = n => { const hp = B.hp; H.ult(n); mmr.step(90); B.x = H.x + 200; return hp - B.hp; }, one = hit(1); mmr.draw();
        const two = hit(2), held = B.held; mmr.draw();
      return { avg, one, two, held, said: LOG.filter(q => q.startsWith('clip:')) }; });
    check(b.one > b.avg * 1.5 && b.two > b.avg * 1.5, `урон ${b.one} и ${b.two}, среднее оружие ${b.avg}`);
    check(b.said.join() === 'clip:ogbuda1,clip:ogbuda2', `звуки: ${b.said}`);
    note(`Старый бог по секундам: ${g.at.join(', ')}; OG Buda: ${Math.round(b.one)} и ${Math.round(b.two)} против ${Math.round(b.avg)} ` +
      `у среднего оружия`);
  },
};
