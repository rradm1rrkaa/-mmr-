/** Accounts: who is signed in, whose progress is on the screen and how it gets to another device. */
const nap = ms => new Promise(ok => setTimeout(ok, ms));
/** The page reloads itself after a sign-in: wait for the new one, not for the old one that is still ready. */
const again = async (p, act, ...args) => {
  await p.eval(() => { window.stale = 1; });
  await p.eval(act, ...args).catch(() => {});
  for (let i = 0; i < 200; i++) {
    await nap(60);
    if (await p.eval(() => !window.stale && !!window.mmr?.app.ready).catch(() => false)) break;
    if (i === 199) throw new Error('страница не открылась заново');
  }
  await p.eval(() => { mmr.talk.auto = null; mmr.step(2); });
};
const press = (p, text, root = '#ui') => p.eval((text, root) => {
  const b = [...document.querySelectorAll(`${root} button`)].filter(q => q.offsetParent && q.textContent.trim().startsWith(text)).at(-1);
  if (!b) throw new Error(`нет кнопки «${text}»: ${document.querySelector(root).textContent.slice(0, 200)}`);
  b.click();
  mmr.step(1);
}, text, root);
const who = p => p.eval(async () => { const S = await import('./js/core/save.js'), B = await import('./js/game/book.js');
  return { name: S.account()?.name || '', admin: S.isAdmin(), gifts: S.save.gifts, mmr: S.save.mmr, ends: Object.keys(S.save.endings)
    .length,
    premium: S.save.premium, percent: B.percent(), title: document.querySelector('.title')?.textContent || '' }; });
/** A token as Google makes it, only without its signature: the page cannot check that anyway. */
const token = o => `x.${Buffer.from(JSON.stringify({ iss: 'https://accounts.google.com', aud: 'test-id', exp: Date.now() / 1000 + 600,
  email: 'player@example.com', email_verified: true, given_name: 'Маша', sub: '123', ...o })).toString('base64url')}.y`;

export default {
  async 'вход по коду даёт аккаунт ведущего, выход возвращает гостя, у каждого свой прогресс'({ open, check }) {
    const p = await open({ title: 1, fresh: false });
    await p.eval(async () => {
      const G = await import('./js/data/google.js'), A = await import('./js/core/account.js');
      localStorage.setItem('test-code', await A.digest('проба 31')); Object.assign(mmr.save(), { gifts: 777, mmr: 55 }); mmr.flush();
      G.SHOW_CODES.push(localStorage.getItem('test-code')); mmr.talk.auto = null;
    });
    await press(p, 'Войти');
    const type = text => p.eval(text => { const f = document.querySelector('.window .field'); f.value = text; }, text);
    await type('чужой код'); await press(p, 'Войти по коду'); await nap(80);
    check((await p.eval(() => document.querySelector('.window').textContent)).includes('Такого кода нет'), 'неверный код принят');
    await type('  Проба 31 ');
    await again(p, () => { [...document.querySelectorAll('.window button')].find(b => b.textContent === 'Войти по коду').click(); });
    const a = await who(p);
    check(a.admin && a.gifts === 999999999 && a.mmr === 999999999 && a.ends === 3 && a.premium && a.percent === 100,
      `ведущий: ${JSON.stringify(a)}`);
    check(a.title.includes('Пульт') && a.title.includes('Книжка: 100%'), `титул ведущего: ${a.title}`);
    await p.eval(() => { mmr.save().gifts = 31; mmr.flush(); });
    await press(p, 'Ведущий'); await press(p, 'Выйти из аккаунта');
    await again(p, () => { [...document.querySelectorAll('.screen button')].find(b => b.textContent === 'Выйти').click(); });
    const g = await who(p);
    check(!g.admin && !g.name && g.gifts === 777 && g.mmr === 55 && !g.title.includes('Пульт'), `гость: ${JSON.stringify(g)}`);
    await again(p, async () => { const G = await import('./js/data/google.js'), A = await import('./js/core/account.js');
      G.SHOW_CODES.push(localStorage.getItem('test-code')); await A.enterByCode('проба 31'); location.reload(); });
    const b = await who(p);
    check(b.admin && b.gifts === 31, `аккаунт забыл прогресс: ${JSON.stringify(b)}`);
  },
  async 'вход через Google: прогресс гостя переходит в аккаунт, часы игрока не мешают, чужие пропуска не принимаются'({ open, check }) {
    // By the clock of a computer that is two hours ahead a token that lives for an hour is long dead. It must be let in all the same.
    const p = await open({ title: 1, fresh: false }), good = token({ exp: Date.now() / 1000 - 3600 });
    const bad = [token({ aud: 'другая игра' }), token({ iss: 'https://evil.example' }), token({ email_verified: false }),
      token({ email: 5 }), 'мусор', '', 'a.b.c'];
    const r = await p.eval(async (good, bad) => {
      const A = await import('./js/core/account.js'), out = { bad: [], id: (await import('./js/data/google.js')).GOOGLE_ID };
      Object.assign(mmr.save(), { gifts: 432, runner: { best: 900, runs: 4 } });
      out.closed = await A.enterByToken(good); // no id in the game yet: nobody can be let in
      A.keys.google = 'test-id';
      for (const t of bad) out.bad.push(await A.enterByToken(t));
      out.why = bad.map(t => A.flaw(A.readToken(t)));
      // The real library is not needed to check our side: the button hands over a token, the rest is ours.
      window.google = { accounts: { id: { initialize(o) { this.o = o; localStorage.setItem('test-ux', `${o.ux_mode} ${
        o.use_fedcm_for_button}`); }, renderButton(node, look) { out.look = look; const b = document
        .createElement('button'); b.textContent = 'Войти с Google'; b.onclick = () => this.o.callback({ credential: good });
          node.append(b); },
        disableAutoSelect() {} } } };
      window.look = out; mmr.talk.auto = null;
      return out;
    }, good, bad);
    check(r.closed === false && r.bad.every(q => q === false), `приняты плохие пропуска: ${JSON.stringify(r)}`);
    check(r.why.every(Boolean) && new Set(r.why).size === 4, `причины отказа не названы: ${r.why}`);
    check(!r.id || /^\d+-\w+\.apps\.googleusercontent\.com$/.test(r.id), 'в GOOGLE_ID лежит не Client ID');
    await press(p, 'Войти'); await nap(60);
    await again(p, () => { [...document.querySelectorAll('.gsi button')][0].click(); });
    const a = await who(p);
    check(a.name === 'Маша' && !a.admin && a.gifts === 432 && a.title.includes('Маша') && !a.title.includes('Пульт'), JSON.stringify(a));
    const kept = await p.eval(() => JSON.stringify(localStorage));
    check(kept.includes('popup false'), 'кнопка Google должна открывать обычное окно: диалог браузера открывается не везде');
    check(!kept.includes('player@example.com'), 'адрес почты лежит в браузере открытым текстом');
    // The button of Google is a frame that does not shrink by itself: on the narrowest phone it must not leave the screen.
    const q = await open({ title: 1, w: 320, h: 568, dpr: 2, touch: true, context: undefined });
    await q.eval(async () => { (await import('./js/core/account.js')).keys.google = 'test-id'; mmr.talk.auto = null;
      window.google = { accounts: { id: { initialize() {}, renderButton(node, look) { const f = document.createElement('div');
        f.id = 'frame'; Object.assign(f.style, { width: `${look.width}px`, height: '40px' }); node.append(f); } } } }; });
    await press(q, 'Войти'); await nap(80);
    const f = await q.eval(() => { const r = document.querySelector('#frame').getBoundingClientRect(),
      w = document.querySelector('.window').getBoundingClientRect(); return [r.left, r.right, w.right, innerWidth].map(Math.round); });
    check(f[0] > 0 && f[1] - f[0] >= 200 && f[1] < f[2] && f[2] <= f[3], `кнопка Google на экране 320 точек: ${f}`);
  },
  async 'прогресс на Google Диске: первый раз сохраняется, на другом устройстве игра спрашивает, какой оставить'({ open, check }) {
    const p = await open({ title: 1, fresh: false }), log = [];
    /** Google Drive in ten lines: one hidden folder, the four requests the game makes. */
    const fake = async (page, file) => page.eval(async (file, good) => {
      const A = await import('./js/core/account.js'); Object.assign(A.keys, { google: 'test-id', drive: true });
      window.drive = { file, calls: [] };
      window.google = { accounts: { id: { initialize() {}, renderButton() {}, disableAutoSelect() {} }, oauth2: { initTokenClient: o => ({
        requestAccessToken() { drive.scope = o.scope; o.callback({ access_token: 'ключ', scope: o.scope, expires_in: 3600 }); } }) } } };
      const real = window.fetch;
      window.fetch = async (url, o = {}) => {
        if (!String(url).startsWith('https://www.googleapis.com')) return real(url, o);
        const m = o.method || 'GET', path = String(url).slice(26), json = d => new Response(JSON.stringify(d), { status: 200 });
        drive.calls.push(`${m} ${path.split('?')[0]}`);
        if (o.headers?.Authorization !== 'Bearer ключ') return new Response('', { status: 401 });
        if (m === 'POST') { drive.body = o.body; drive.file = o.body.split('\r\n\r\n')[2].split('\r\n--')[0]; return json({ id: 'f1' }); }
        if (m === 'PATCH') { drive.file = o.body; return json({ id: 'f1' }); }
        if (path.includes('alt=media')) return new Response(drive.file, { status: 200 });
        return json({ files: drive.file ? [{ id: 'f1' }] : [] });
      };
      if (good) await A.enterByToken(good);
      mmr.talk.auto = null; mmr.app.scenes.title.leave(); await mmr.goto('title');
    }, file, token({}));
    const words = () => p.eval(() => document.querySelector('.window')?.textContent || '');
    await p.eval(() => { mmr.save().gifts = 1500; });
    await fake(p, '');
    // The Drive has its own settings in the console of Google: while they are not made, its button must not be shown.
    const turn = on => p.eval(async on => { document.querySelector('.window .close')?.click(); mmr.step(1);
      (await import('./js/core/account.js')).keys.drive = on; }, on);
    await turn(false); await press(p, 'Маша');
    check(!(await words()).includes('Google Диск') && (await words()).includes('Сохранить в файл'), `Диск не настроен: ${await words()}`);
    await turn(true); await press(p, 'Маша'); await press(p, 'Связать с Google Диском'); await nap(150);
    const first = await p.eval(() => ({ ...drive, saved: JSON.parse(drive.file) }));
    log.push(...first.calls);
    check(first.scope.endsWith('/drive.appdata'), `лишние права: ${first.scope}`);
    check(first.body.includes('"appDataFolder"') && first.saved.game === 'mmr.exe' && first.saved.save.gifts === 1500,
      `на Диск ушло не то: ${first.body.slice(0, 300)}`);
    check((await words()).includes('Прогресс на Google Диске'), await words());
    // What lies there is our own past: it is replaced without questions.
    await p.eval(() => { mmr.save().gifts = 1600; }); await press(p, 'Сохранить сейчас'); await nap(150);
    const second = await p.eval(async () => { const C = await import('./js/core/cloud.js'), was = drive.calls.length;
      const idle = await C.beat();
      const quiet = drive.calls.length === was; mmr.save().gifts = 1700; const sent = await C.beat(); return {
        gifts: JSON.parse(drive.file).save
        .gifts, last: drive.calls.at(-1), idle, quiet, sent, ask: document.querySelector('#ui').textContent.includes('Какой прогресс') };
          });
    check(second.gifts === 1700 && second.last.startsWith('PATCH') && second.idle && second.quiet && second.sent && !second.ask,
      `повторное сохранение: ${JSON.stringify(second)}`);
    const file = await p.eval(() => drive.file);
    // Another device: the same account, an empty browser.
    const q = await open({ title: 1, fresh: false, context: undefined });
    await q.eval(() => { Object.assign(mmr.save(), { played: 900, gifts: 88 }); mmr.save().settings.music = 0.1; });
    await fake(q, file);
    await press(q, 'Маша'); await press(q, 'Связать с Google Диском'); await nap(150);
    check(await q.eval(() => document.querySelector('#ui').textContent.includes('Какой прогресс оставить?')), 'игра не спросила');
    await press(q, 'Отмена'); await nap(60);
    check(await q.eval(() => mmr.save().gifts === 88 && JSON.parse(drive.file).save.gifts === 1700), 'отмена всё равно что-то заменила');
    await press(q, 'Связать с Google Диском').catch(() => press(q, 'Сохранить сейчас')); await nap(150);
    await again(q, () => { [...document.querySelectorAll('#ui button')].filter(b => b.textContent === 'На Google Диске').at(-1).click(); });
    const other = await q.eval(() => [mmr.save().gifts, mmr.save().settings.music]);
    check(other[0] === 1700 && other[1] === 0.1, `на другом устройстве: ${other}`);
    // Meanwhile the other device has written there: the first one must not overwrite it silently.
    const clash = await p.eval(async () => { const C = await import('./js/core/cloud.js'), d = JSON.parse(drive.file); d.save.rev = 'чужая';
      d.save.gifts = 9999; drive.file = JSON.stringify(d); mmr.save().gifts = 1; return [await C.beat(), JSON.parse(drive.file)
        .save.gifts]; });
    check(clash[0] === false && clash[1] === 9999, `чужая запись затёрта: ${clash}`);
    check(log.length === 2, `запросов при первом сохранении: ${log}`);
  },
  async 'прогресс в файле: туда и обратно без потерь, чужие файлы ничего не портят'({ open, check }) {
    const p = await open();
    const r = await p.eval(async () => {
      const S = await import('./js/core/save.js'), out = {}, s = S.save;
      Object.assign(s, { gifts: 4321, hero: 'fur', heroes: { teacher: 1, fur: 1 }, hat: 'santa', hats: { santa: 1 } });
      s.settings.music = 0.25;
      const text = S.pack(), back = S.unpack(text);
      out.same = JSON.stringify(back) === JSON.stringify(s);
      out.bad = ['', '{}', '[]', 'null', '{"game":"mmr.exe"}', '{"game":"mmr.exe","save":[]}', '{"game":"другая","save":{}}',
        '{{{'].map(t =>
        S.unpack(t));
      const d = JSON.parse(text); Object.assign(d.save, { hero: 'дракон', hat: 'нет такой', gifts: 'много', bag: { mandarin: 2, бомба: 9 },
        stats: 5 }); d.save.heroes.дракон = 1;
      const odd = S.unpack(d); out.odd = [odd.hero, odd.hat, odd.gifts, odd.bag.бомба, odd.heroes.дракон, typeof odd.stats,
        odd.bag.mandarin];
      s.settings.music = 0.9; S.replace(back); out.settings = S.save.settings.music; out.gifts = S.save.gifts;
      return out;
    });
    check(r.same, 'файл изменил прогресс');
    check(r.bad.every(q => q === null), `принят чужой файл: ${JSON.stringify(r.bad)}`);
    check(JSON.stringify(r.odd) === JSON.stringify(['teacher', '', 240, undefined, undefined, 'object', 2].map(v => v ?? null)),
      JSON.stringify(r.odd));
    check(r.settings === 0.9 && r.gifts === 4321, `настройки должны остаться здешними: ${r.settings}, ${r.gifts}`);
    // The same through the window: a file with progress, a file with rubbish.
    const q = await open({ title: 1, fresh: false }), text = await p.eval(async () => (await import('./js/core/save.js')).pack());
    const give = body => { const d = new DataTransfer(), f = document.querySelector('.window input[type=file]');
      d.items.add(new File([body],
      'progress.json')); f.files = d.files; f.dispatchEvent(new Event('change')); };
    await q.eval(() => { Object.assign(mmr.save(), { played: 0, story: null, gifts: 5 }); });
    await press(q, 'Войти'); await q.eval(give, 'привет'); await nap(80);
    check((await q.eval(() => document.querySelector('.window').textContent)).includes('Это не файл прогресса'), 'мусор не назван мусором');
    await again(q, give, text);
    check(await q.eval(() => mmr.save().gifts) === 4321, 'прогресс из файла не открылся');
  },
};
