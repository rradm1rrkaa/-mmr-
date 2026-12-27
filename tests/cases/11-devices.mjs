const SIZES = { 'монитор 1920×1080': { w: 1920, h: 1080 }, 'ноутбук 1366×768': { w: 1366, h: 768 },
  'проектор 1280×720': { w: 1280, h: 720 }, 'телефон лёжа 844×390': { w: 844,
  h: 390, dpr: 3, touch: true }, 'телефон стоя 390×844': { w: 390, h: 844, dpr: 3, touch: true },
  // The smallest phones still in use and a tablet in both positions: everything that fits here fits anywhere.
  'малыш лёжа 568×320': { w: 568, h: 320, dpr: 2, touch: true }, 'малыш стоя 360×640': { w: 360, h: 640, dpr: 2, touch: true },
  'планшет стоя 768×1024': { w: 768, h: 1024, dpr: 1, touch: true }, 'планшет лёжа 1024×768': { w: 1024, h: 768, dpr: 1, touch: true } };
/** Finds what a person would call broken: things outside the screen, cut text, tiny buttons, controls on top of each other. */
const inspect = touch => {
  const bad = [], W = innerWidth, H = innerHeight, shown = n => n.offsetParent !== null || getComputedStyle(n).position === 'fixed',
    name = n => (n.ariaLabel || n.textContent || n.className).trim().slice(0, 26);
  const scrolls = n => { for (let p = n.parentElement; p; p = p.parentElement) { const s = getComputedStyle(p);
    if (/(auto|scroll)/.test(s.overflowY + s.overflowX) && (p.scrollHeight > p.clientHeight + 1
    || p.scrollWidth > p.clientWidth + 1)) return true; } return false; };
  for (const b of document.querySelectorAll('button, input')) {
    if (!shown(b)) continue;
    const r = b.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    if (touch && b.type !== 'range' && (r.height < 43.5
      || r.width < 43.5)) bad.push(`мелкая кнопка «${name(b)}» ${Math.round(r.width)}×${Math.round(r.height)}`);
    if (!scrolls(b) && (r.left < -1 || r.right > W + 1 || r.top < -1 || r.bottom > H + 1)) bad.push(`за краем «${name(b)}»`);
  }
  for (const n of document.querySelectorAll('.btn, h1, h2, .card b, .big, .hud-goal, .talk .text')) if (shown(n)
    && !n.classList.contains('dot') && n.scrollWidth > n.clientWidth + 2 && n.clientWidth) bad.push(`обрезан текст «${name(n)}»`);
  const zones = ['.hud-me', '.hud-top', '.hud-goal', '.hud-arms', '.hud-items', '.boss', '.tb.fire', '.tb.jump', '.tb.dash', '.tb.ult',
    '.tb.ult2',
    '.tb.slide', '.tb.swap', '.tb.item', '.tb.board', '.tb.pause', '.tb.journal', '.tb.use', '.tb.low', '.clawside',
      '.clawodds', '.title .top', '.title .logo', '.title .modes', '.title .side'].map(q => [q, document.querySelector(q)])
    .filter(([, n]) => n && shown(n) && n.getBoundingClientRect().width);
  for (let i = 0; i < zones.length; i++) for (let j = i + 1; j < zones.length; j++) { const a = zones[i][1].getBoundingClientRect(),
    b = zones[j][1].getBoundingClientRect(), x = Math.min(a.right, b.right) - Math.max(a.left, b.left), y = Math.min(a.bottom,
    b.bottom) - Math.max(a.top, b.top); if (x > 5
    && y > 5) bad.push(`${zones[i][0]} перекрывает ${zones[j][0]} на ${Math.round(x)}×${Math.round(y)}`); }
  if (document.documentElement.scrollWidth > W + 1) bad.push('страница шире экрана');
  for (const n of document.querySelectorAll('.window')) { const r = n.getBoundingClientRect(); // something wide inside pushes it apart
    if (r.left < -1 || r.right > W + 1) bad.push(`окно шире экрана на ${Math.round(Math.max(-r.left, r.right - W))}`); }
  return bad;
};
const cases = {};
for (const [title, size] of Object.entries(SIZES)) cases[`${title}: ничего не обрезано и не перекрыто`] = async ({ open, check, note }) => {
  const p = await open({ ...size, title: 1 }), bad = [], wait = ms => new Promise(ok => setTimeout(ok, ms));
  const see = async where => { await p.eval(() => { mmr.step(2); mmr.draw(); }); for (const b of await p.eval(inspect,
    !!size.touch)) bad.push(`${where}: ${b}`); };
  await p.eval(() => { Object.assign(mmr.save(), { gifts: 1234, mmr: 640, board: 'plywood', boards: { plywood: 1 } });
    mmr.talk.auto = null; });
  // The sign-in window is measured as it is with Google: its button is a frame of a fixed size, ten pixels wider on each side.
  await p.eval(async () => { (await import('./js/core/account.js')).keys.google = 'test-id'; window.google = { accounts: { id: {
    initialize() {}, disableAutoSelect() {}, renderButton(node, o) { const f = document.createElement('div'); f.className = 'gframe';
      Object.assign(f.style, { width: `${o.width + 20}px`, height: '44px', margin: '-2px -10px', background: '#1a73e8' });
      node.append(f); } } } }; });
  await see('титул');
  for (const n of ['Пасс', 'Шкафчик', 'Ларёк', 'Ящики', 'Книжка', 'Войти', 'Настройки']) { await p.eval(n => {
    [...document.querySelectorAll('.title button')].find(q => q.textContent.startsWith(n)).click(); }, n); await wait(80); await see(n);
    await p.eval(() => { document.querySelector('.window .close').click(); mmr.step(2); }); }
  await p.eval(async () => { mmr.ui.clear(); await mmr.goto('story', { fresh: true }); const s = mmr.save().story; Object.assign(s.flags,
    { woke: 1, note: 1, sawDed: 1 }); mmr.story.go('town', 'home'); const h = mmr.story.world.me; h.x = 1690; h.take('garland');
    h.take('mic'); h.ultK = 100; mmr.input.device = document.documentElement.classList.contains('touch') ? 'touch' : 'keys'; mmr.step(20);
    });
  await see('город');
  await p.eval(() => { const w = mmr.story.world; w.me.x = w.npcs.find(n => n.id === 'tik').x - 30; mmr.step(10);
    mmr.story.run(w.near.fn); }); await wait(1700);
    await see('диалог');
  // The hero with two moves has one button more than the others.
  await p.eval(async () => { mmr.ui.clear(); mmr.talk.auto = () => 0; mmr.talk.busy = false; mmr.save().hero = 'ogbuda';
    mmr.story.go('town', 'home'); mmr.story.world.me.x = 1690;
      mmr.input.device = document.documentElement.classList.contains('touch') ? 'touch'
      : 'keys'; mmr.step(20); }); await see('OG Buda');
  await p.eval(async () => { mmr.ui.clear(); mmr.talk.auto = () => 0; mmr.talk.busy = false; mmr.input.tap('pause'); mmr.step(1); });
    await see('пауза');
  await p.eval(async () => { mmr.ui.clear(); mmr.story.running = false; mmr.story.go('lair', 'boss'); const w = mmr.story.world,
    touch = document.documentElement.classList.contains('touch'); w.me.x = 170; w.me.take('garland'); w.me.take('mic');
    (await import('./js/story/arena.js')).startFight(w, true); document.querySelector('.place')?.remove(); mmr.step(40);
    mmr.input.device = touch ? 'touch' : 'keys'; mmr.step(2); }); await see('бой с боссом');
  await p.eval(() => { mmr.ui.clear(); mmr.story.running = false; mmr.story.go('house', 'in', true); mmr.story.world.nb.away = true;
    Object.assign(mmr.save().story.flags, { l1: 1, l2: 1 }); mmr.story.world.me.x = 1094; mmr.step(5); mmr.talk.auto = null;
    mmr.input.tap('use'); mmr.step(1); }); await wait(60); await see('кодовый замок');
  await p.eval(() => { mmr.ui.clear(); mmr.talk.auto = () => 0; mmr.story.running = false; });
  await p.eval(async () => { mmr.ui.clear(); await mmr.goto('runner'); mmr.step(30); }); await see('раннер');
  await p.eval(() => { const r = mmr.app.scenes.runner; r.world.me.inv = 0; r.world.me.ride = null; r.world.me.hurt(9999, 0, 'Сугроб');
    mmr.step(3); }); await see('конец забега');
  await p.eval(async () => { mmr.ui.clear(); await mmr.goto('claw'); mmr.step(5); }); await see('хватайка');
  for (const [kind, name] of [['bench', 'жим'], ['run', 'дорожка']]) {
    await p.eval(async kind => { mmr.ui.clear(); await mmr.goto('train', { kind, back: 'title' }); mmr.step(40); }, kind);
    await wait(300); await see(`${name}, выбор`);
    await p.eval(() => { mmr.app.scenes.train.start(); mmr.step(80); }); await see(`${name}, подход`);
    await p.eval(() => { const s = mmr.app.scenes.train; for (let i = 0; i < 1800 && s.st !== 'result'; i++) mmr.step(1); });
    await see(`${name}, итог`);
  }
  await p.eval(async () => { mmr.ui.clear(); await mmr.goto('net'); mmr.step(5); }); await see('сеть');
  // The longest title there is: nine digits twice, a name, the remote control and every button of the menu.
  await p.eval(async () => { const { signIn } = await import('./js/core/save.js'), { adminSave } = await import('./js/game/admin.js');
    signIn({ id: '0123456789abcdef0123', name: 'Александра-Виктория', admin: true }, adminSave); mmr.save().fork = {}; mmr.ui.clear();
    await mmr.goto('title'); mmr.step(2); }); await see('титул ведущего');
  await p.eval(() => { mmr.talk.auto = null; [...document.querySelectorAll('.title button')].find(q => q.textContent === 'Пульт').click();
    });
  await wait(60); await see('пульт');
  check(!bad.length, bad.slice(0, 14).join('\n    '));
  note('два титула, восемь окон, город, диалог, пауза, бой, замок, раннер, хватайка, жим, дорожка, сеть');
};
cases['телефон: палец ведёт героя, прыгает и стреляет настоящими касаниями'] = async ({ open, check }) => {
  const p = await open({ w: 844, h: 390, dpr: 3, touch: true });
  await p.eval(async () => { mmr.ui.clear(); await mmr.goto('story', { fresh: true }); Object.assign(mmr.save().story.flags, { woke: 1,
    note: 1, sawDed: 1 }); mmr.story.go('town', 'home'); mmr.story.world.foes = []; mmr.step(5); });
  const x0 = await p.eval(() => mmr.story.world.me.x), at = q => p.eval(q => { const r = document.querySelector(q)
    .getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, q);
  await p.touch('touchStart', [[120, 280]]); await p.touch('touchMove', [[190, 280]]);
  await p.eval(() => mmr.step(40));
  const x1 = await p.eval(() => mmr.story.world.me.x);
  await p.touch('touchEnd', []);
  await p.eval(() => mmr.step(20));
  const jump = await at('.tb.jump'), fire = await at('.tb.fire');
  await p.touch('touchStart', [jump]); await p.eval(() => mmr.step(12));
  const up = await p.eval(() => mmr.story.world.me.onGround);
  await p.touch('touchEnd', []); await p.eval(() => mmr.step(60));
  await p.touch('touchStart', [fire]); await p.eval(() => mmr.step(6));
  const shots = await p.eval(() => mmr.story.world.shots.length);
  await p.touch('touchEnd', []);
  check(x1 > x0 + 60, `не идёт: ${x0} → ${x1}`); check(!up, 'не прыгает'); check(shots > 0, 'не стреляет');
};
cases['телефон: окна и дорожки пасса листаются настоящим пальцем'] = async ({ open, check }) => {
  const p = await open({ w: 667, h: 340, dpr: 2, touch: true, title: 1 }), wait = ms => new Promise(ok => setTimeout(ok, ms));
  const show = async name => { await p.eval(name => { document.querySelector('.window .close')?.click(); [...document.querySelectorAll(
    '.title button')].find(q => q.textContent.startsWith(name)).click(); mmr.step(2); }, name); await wait(250); };
  const drag = async (x, y, dx, dy) => { await p.touch('touchStart', [[x, y]]); for (let i = 1; i <= 8; i++) { await p.touch('touchMove', [[
    x + dx * i / 8, y + dy * i / 8]]); await wait(16); } await p.touch('touchEnd', []); await wait(250); };
  await p.eval(() => { mmr.talk.auto = null; });
  await show('Пасс');
  const track = () => p.eval(() => [document.querySelector('.track').scrollLeft, document.querySelector('.window .body').scrollTop]);
  const a = await track(); await drag(500, 180, -240, 0); const b = await track(); await drag(500, 240, 0, -120); const c = await track();
  check(b[0] > a[0] + 80, `дорожка пасса не едет вбок: ${a} → ${b}`);
  check(c[1] > b[1] + 20, `окно пасса не едет вниз, если вести по наградам: ${b} → ${c}`);
  for (const name of ['Ларёк', 'Книжка', 'Настройки']) { await show(name); await drag(260, 280, 0, -160);
    const y = await p.eval(() => document.querySelector('.window .body').scrollTop); check(y > 60, `${name} не листается: ${y}`); }
};
cases['геймпад: ходит, прыгает, листает меню'] = async ({ open, check }) => {
  const p = await open({ title: 1 });
  const r = await p.eval(async () => {
    const pad = { connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 16 }, () => ({
      pressed: false })) }, out = {};
    navigator.getGamepads = () => [pad];
    const tapp = i => { pad.buttons[i].pressed = true; mmr.step(1); pad.buttons[i].pressed = false; mmr.step(1); };
    const first = document.activeElement; tapp(13); out.menu = document.activeElement !== first
      && document.activeElement.tagName === 'BUTTON';
    mmr.ui.clear(); await mmr.goto('story', { fresh: true }); Object.assign(mmr.save().story.flags, { woke: 1, note: 1, sawDed: 1 });
      mmr.story.go('town', 'home'); mmr.step(5);
    const h = mmr.story.world.me, x = h.x; pad.axes[0] = 1; mmr.step(30); out.walk = h.x > x + 40; pad.axes[0] = 0; mmr.step(20);
    pad.buttons[0].pressed = true; mmr.step(8); out.jump = !h.onGround; pad.buttons[0].pressed = false; mmr.step(60);
    pad.axes[2] = 0; pad.axes[3] = -1; mmr.step(2); out.aim = Math.abs(h.aim + Math.PI / 2) < 0.2;
    return out;
  });
  check(r.menu && r.walk && r.jump && r.aim, JSON.stringify(r));
};
export default cases;
