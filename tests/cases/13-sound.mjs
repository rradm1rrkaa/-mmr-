export default {
  async 'у каждой мелодии и каждого звука есть сигнал, и ничего не перегружено'({ page, site, check, note }) {
    // Real time and a real audio graph: an analyser listens instead of a person.
    const p = await page(`${site.url}?show=1&fresh=1&quick=1`, {});
    await p.until(() => window.mmr?.app.ready, 20000);
    await p.key('KeyL');
    const r = await p.eval(async () => {
      const A = await import('./js/core/audio.js'), M = await import('./js/core/music.js'), wait = ms => new Promise(ok => setTimeout(ok,
        ms)), out = { songs: {}, bad: [], sfx: 0 };
      A.unlock(); await wait(200);
      const ac = A.audio.ctx, ear = ac.createAnalyser(), buf = new Float32Array(ear.fftSize = 8192);
      const peak = async (ms, node) => { node.connect(ear); let top = 0; const end = performance.now() + ms;
        while (performance.now() < end) { await wait(60); ear.getFloatTimeDomainData(buf); for (const v of buf) {
        if (!Number.isFinite(v)) return NaN; top = Math.max(top, Math.abs(v)); } } node.disconnect(ear); return top; };
      for (const id of Object.keys(M.music.list)) { M.play(id); const v = await peak(1000, A.audio.music);
        out.songs[id] = Math.round(v * 100) / 100; if (!(v > 0.01 && v < 1)) out.bad.push(`${id} ${v}`); }
      // The war drums of a fight lie on top of the tune: heard even in the quiet cave, and never through the roof.
      out.war = {};
      for (const id of ['final', 'troll', 'cave']) { M.play(id); M.music.rage = 1; const v = await peak(1100, A.audio.music);
        out.war[id] = Math.round(v * 100) / 100; if (!(v > (id === 'cave' ? out.songs[id] * 1.2 : 0.01)
          && v < 1)) out.bad.push(`${id} в ярости ${v}`); }
      M.music.rage = 0; M.play(''); out.state = ac.state;
      const src = await (await fetch('js/core/audio.js')).text(), names = [...src.matchAll(/(?:^|[,{\s])(\w+): \[\[/g)].map(m => m[1]);
      for (const n of names) if (A.hasSfx(n)) { A.sfx(n); out.sfx++; await wait(4); } else out.bad.push(`нет ${n}`);
      return out;
    });
    check(r.state === 'running', `звук ${r.state}`);
    check(!r.bad.length, r.bad.join(', '));
    note(`мелодий ${Object.keys(r.songs).length}, пик ${Math.min(...Object.values(r.songs))}–${Math.max(...Object.values(r.songs))}, ` +
      `с боевыми барабанами до ${Math.max(...Object.values(r.war))}; звуков ${r.sfx}`);
  },
  async 'звук возвращается с нажатием клавиши после сбоя звукового устройства'({ page, site, check, note }) {
    const p = await page(`${site.url}?show=1&fresh=1&quick=1`, {});
    await p.until(() => window.mmr?.app.ready, 20000);
    await p.key('KeyL'); // a gesture that presses no button of the menu
    await p.eval(async () => { window.A = await import('./js/core/audio.js'); window.M = await import('./js/core/music.js'); A.unlock();
      M.play('title');
      window.old = A.audio.ctx; old.dispatchEvent(new Event('error')); });
    // A busy computer may refuse the new device as well. A player goes on pressing keys, and so does the test.
    let presses = 0, now;
    do { await p.key('KeyL'); presses++; await new Promise(ok => setTimeout(ok, 1500));
      now = await p.eval(() => ({ fresh: A.audio.ctx !== old, state: A.audio.ctx.state, song: M.music.now, hidden: document.hidden })); }
    while (!(now.fresh && now.state === 'running' && now.song === 'title') && presses < 12);
    check(now.fresh && now.state === 'running' && now.song === 'title', `нажатий ${presses}: ${JSON.stringify(now)}`);
    note(`нажатий до звука: ${presses}`);
    const top = await p.eval(async () => { const ac = A.audio.ctx, ear = ac.createAnalyser(), buf = new Float32Array(ear.fftSize = 8192);
      A.audio.music.connect(ear); let v = 0;
      for (let i = 0; i < 25; i++) { await new Promise(ok => setTimeout(ok, 60)); ear.getFloatTimeDomainData(buf);
        for (const q of buf) v = Math.max(v, Math.abs(q)); } return v; });
    check(top > 0.01, `после сбоя тишина: ${top}`);
  },
  async 'каждый звук, который просит игра, существует'({ open, check, note }) {
    const p = await open();
    const r = await p.eval(async () => {
      const A = await import('./js/core/audio.js'), files = ['game/hero', 'game/world', 'game/foes', 'game/arms', 'game/java',
        'game/ults', 'game/companions', 'game/bosses', 'game/neighbor', 'game/birds', 'game/eggs', 'story/home', 'story/town',
        'story/wild', 'story/house', 'story/tower', 'story/gym', 'story/scene', 'story/arena', 'story/ending', 'modes/runner',
        'modes/claw', 'modes/net', 'ui/dom', 'ui/talk', 'ui/shop', 'ui/locker', 'ui/crates', 'ui/pass', 'modes/train', 'ui/code', 'ui/menu',
        'ui/journal', 'ui/settings', 'game/rage', 'ui/account', 'ui/admin', 'ui/book', 'main'], lost = new Set();
      let n = 0;
      for (const f of files) { const t = await (await fetch(`js/${f}.js`)).text(); for (const m of t.matchAll(/sfx\('(\w+)'/g)) { n++;
        if (!A.hasSfx(m[1])) lost.add(`${f}: ${m[1]}`); } }
      return { n, lost: [...lost] };
    });
    check(!r.lost.length, r.lost.join(', '));
    note(`обращений к звукам: ${r.n}`);
  },
};
