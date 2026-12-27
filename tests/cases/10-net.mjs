/** Several tabs of one browser: they find each other without the internet and then talk over real WebRTC. */
const tabs = async (open, n) => {
  const list = [];
  for (let i = 0; i < n; i++) list.push(await open({ query: '&net=local', w: 900, h: 520, fresh: i === 0 }));
  for (const [i, p] of list.entries()) await p.eval(i => { mmr.ui.clear(); mmr.save().net.nick = ['Аня', 'Боря', 'Вика', 'Гриша'][i];
    mmr.save().hero = ['teacher', 'naruto', 'oldgod', 'kaneki'][i]; mmr.seed(50 + i); }, i);
  return list;
};
const room = async (list, check) => {
  await list[0].eval(() => mmr.goto('net'));
  await list[0].eval(() => { mmr.app.scenes.net.create(); });
  const code = await list[0].until(() => mmr.app.scenes.net.room?.code, 20000);
  for (const p of list.slice(1)) { await p.eval(() => mmr.goto('net')); await p.eval(c => { mmr.app.scenes.net.join(c); }, code); }
  for (const p of list) await p.until(n => mmr.app.scenes.net.players.size === n && mmr.app.scenes.net.state === 'lobby', 45000,
    list.length);
  check(/^[A-Z2-9]{5}$/.test(code), `код ${code}`);
  return code;
};
/** Everyone runs at the nearest rival and throws whatever is in hand. */
const battler = `w => { const h = w.me, c = { left: 0, right: 0, up: 0, down: 0, jump: 0, jumpHeld: 1, dash: 0, use: 0, fire: 0, ult: ` +
  `h.ultK >= 100, item: 0, slot: h.slots[1] ? 1 : h.slots[2] ? 2 : -1, wheel: 0, aim: null };
  const t = w.targets(h.team).sort((a, b) => Math.hypot(a.x - h.x, a.y - h.y) - Math.hypot(b.x - h.x, b.y - h.y))[0]; if (!t) return c;
  const d = t.x - h.x; c.aim = { x: d, y: t.y - 30 - h.muzzleY - Math.abs(d) * 0.05 }; c.fire = Math.abs(d) < 340 ? 1 : 0;
    if (Math.abs(d) > 150) { c.left = d < 0 ? 1 : 0; c.right = d > 0 ? 1 : 0; }
  if ((t.y < h.y - 50 || Math.random() < 0.02) && (h.onGround || h.vy > 0)) c.jump = 1; return c; }`;
/** Every tab runs by itself about twelve times faster than life. */
const race = list => Promise.all(list.map(p => p.eval(() => {
  clearInterval(window.racing);
  window.racing = setInterval(() => mmr.step(6, 1 / 40), 12);
})));
const halt = list => Promise.all(list.map(p => p.eval(() => { clearInterval(window.racing); })));
const pause = ms => new Promise(ok => setTimeout(ok, ms));
const spin = (list, n, dt) => Promise.all(list.map(p => p.eval((n, dt) => mmr.step(n, dt), n, dt)));
const look = p => p.eval(() => { const s = mmr.app.scenes.net; return { state: s.state, wave: s.wave,
  kills: [...s.players.values()].map(q => `${q.card[0]} ${q.kills}`), heroes: s.world?.heroes.length, foes: s.world?.foes.length,
  tree: Math.round(s.world?.tree?.hp || 0) }; });

export default {
  async 'снежная битва в трёх вкладках сыграна до конца'({ open, check, note }) {
    const list = await tabs(open, 3);
    await room(list, check);
    await list[0].eval(() => { mmr.app.scenes.net.mode = 'battle'; mmr.app.scenes.net.launch(); });
    for (const p of list) { await p.until(() => mmr.app.scenes.net.state === 'game', 30000);
      await p.eval(`(() => { const s = mmr.app.scenes.net; window.purse = [mmr.save().gifts, mmr.save().earned]; s.bot = ` +
      `${battler}; })()`); }
    const t0 = Date.now();
    await race(list);
    while (Date.now() - t0 < 90000 && (await look(list[0])).state !== 'over') await pause(400);
    await pause(600);
    await halt(list);
    const all = [];
    for (const p of list) { await p.until(() => mmr.app.scenes.net.state === 'over', 4000).catch(() => {}); all.push(await look(p)); }
    check(all.every(a => a.state === 'over'), `не закончили: ${JSON.stringify(all)}`);
    check(all.every(a => a.kills.join() === all[0].kills.join()) && all[0].kills.some(k => k.endsWith(' 10')),
      `счёт разошёлся: ${JSON.stringify(all.map(a => a.kills))}`);
    const pay = [];
    for (const p of list) pay.push(await p.eval(() => [mmr.save().gifts - window.purse[0], mmr.save().earned - window.purse[1],
      mmr.app.scenes.net.world.t / 60]));
    const snow = await list[0].eval(async () => (await import('./js/data/calendar.js')).isSnowDay()), avg = k => pay.reduce((n,
      a) => n + a[k] / a[2], 0) / pay.length;
    const gifts = avg(0), mmr1 = avg(1) / (snow ? 5 : 1);
    check(gifts > 51 && gifts < 95, `битва приносит ${gifts.toFixed(1)} подарков в минуту`);
    note(`счёт у всех одинаковый: ${all[0].kills.join(', ')}; матч ${pay[0][2].toFixed(1)} мин, в среднем ${gifts.toFixed(1)} подарков ` +
      `и ${mmr1.toFixed(1)} MMR в минуту`);
  },
  async 'оборона ёлки вдвоём, обрыв гостя не ломает игру'({ open, check, note }) {
    const list = await tabs(open, 2);
    await room(list, check);
    await list[0].eval(() => { mmr.app.scenes.net.mode = 'defend'; mmr.app.scenes.net.launch(); });
    for (const p of list) { await p.until(() => mmr.app.scenes.net.state === 'game', 30000);
      await p.eval(`(() => { const s = mmr.app.scenes.net; s.bot = ${battler}; s.world.free = true; s.world.me.pow; ` +
      `Object.assign(s.world.me.st, { p: 6 }); s.world.me.take('garland'); })()`); }
    let sawFoes = 0, both = 0;
    for (let i = 0; i < 400; i++) { await spin(list, 8, 1 / 36); if (i % 10 === 0) { const [a, b] = [await look(list[0]),
      await look(list[1])]; if (b.foes > 0) sawFoes++; if (a.wave === b.wave) both++; if (a.wave >= 3) break; } }
    const before = await look(list[0]);
    check(sawFoes > 0 && both > 0 && before.wave >= 2, `гость не видит врагов: ${sawFoes}, ${JSON.stringify(before)}`);
    await list[1].close();
    await new Promise(ok => setTimeout(ok, 500));
    for (let i = 0; i < 40 && (await look(list[0])).heroes > 1; i++) { await spin(list.slice(0, 1), 4, 1 / 40);
      await new Promise(ok => setTimeout(ok, 250)); }
    const alone = await look(list[0]);
    check(alone.state === 'game' && alone.heroes === 1, `после обрыва: ${JSON.stringify(alone)}`);
    await race(list.slice(0, 1));
    for (let i = 0; i < 200 && (await look(list[0])).state !== 'over'; i++) await pause(400);
    await halt(list.slice(0, 1));
    const end = await look(list[0]);
    check(end.state === 'over' && end.wave === 8, `конец: ${JSON.stringify(end)}`);
    note(`до обрыва волна ${before.wave}, после обрыва хозяин доиграл один: волна ${end.wave}, ёлка ${end.tree}`);
  },
  async 'мусор в сообщениях, чужая комната и уход хозяина объясняются понятно'({ open, check, note }) {
    const list = await tabs(open, 2);
    await room(list, check);
    await list[0].eval(() => { mmr.app.scenes.net.mode = 'battle'; mmr.app.scenes.net.launch(); });
    for (const p of list) await p.until(() => mmr.app.scenes.net.state === 'game', 30000);
    const junk = [['s'], ['s', [1, 2, 3]], ['s', ['x', null, {}, 1, 1, 1, 1, 1, 1]], ['s', [1e99, -1e99, 1, 1, 1, 1, 1, 99, 1]], ['f'],
      ['f', { kind: 7 }], ['f', { kind: 'salute', x: 'a', dmg: 1e9, r: -5, life: 1e9, blast: 1e6 }], ['z', 'host', 1e9], ['zap',
      [[null]]], ['p', 'x'], ['t', {}], ['d', null], ['x', 5, 5], ['hi', [{}, 'root', 'x', {}, []]], ['go', 'evil'], [null], 'строка'];
    await list[1].eval(async list => { for (const m of list) { mmr.app.scenes.net.room.send('host', m, true);
      } mmr.app.scenes.net.room.links.get('host').sure.send('{битый json'); }, junk);
    for (let i = 0; i < 20; i++) await spin(list, 4, 1 / 40);
    const ok = await list[0].eval(() => { const s = mmr.app.scenes.net, h = s.world.heroes[1]; return s.state === 'game'
      && Number.isFinite(h.x) && h.x >= 0 && h.x <= 1500 && s.world.me.hp > 0; });
    check(ok, 'мусор испортил игру хозяина');
    await list[0].eval(() => mmr.goto('title'));
    const text = await list[1].until(() => document.querySelector('.rose')?.textContent, 14000);
    check(/Хозяин/.test(text), text);
    const lost = await list[1].eval(async () => { await mmr.goto('net'); mmr.app.scenes.net.join('ZZZZZ'); return true; });
    const none = lost && await list[1].until(() => document.querySelector('.rose')?.textContent, 20000);
    check(/не отвечает/.test(none), none);
    note(`«${text}» / «${none}»`);
  },
  async 'ссылка-приглашение открывает сразу комнату, а не чёрный экран'({ open, check }) {
    const p = await open({ title: 1, query: '&net=local&room=qqqqq' });
    await p.eval(() => { mmr.step(30); mmr.draw(); });
    check(await p.eval(() => mmr.app.name === 'net' && /QQQQQ/.test(document.getElementById('ui').textContent)),
      'не стучится в комнату из ссылки');
    check(/не отвечает/.test(await p.until(() => document.querySelector('.rose')?.textContent, 20000)), 'нет объяснения');
  },
};
