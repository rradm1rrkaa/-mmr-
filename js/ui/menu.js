import { el, btn, ui, pic, confirmBox } from './dom.js';
import { logo, icons, item, gift } from './pics.js';
import { save, account, isAdmin } from '../core/save.js';
import { openAccount } from './account.js';
import { openAdmin } from './admin.js';
import { openBook } from './book.js';
import { percent } from '../game/book.js';
import { canFull, setFull, isFull, watchFull } from '../core/full.js';
import { app, goto } from '../core/app.js';
import { fmt } from '../core/util.js';
import { rankOf } from '../game/progress.js';
import { openSettings } from './settings.js';
import { openShop } from './shop.js';
import { openLocker } from './locker.js';
import { openCrates } from './crates.js';
import { openPass, passReady } from './pass.js';
import { openCalendar } from './calendar.js';
import { isSnowDay } from '../data/calendar.js';
import { openJournal } from './journal.js';
import { sprite } from '../art/paint.js';
import { C } from '../art/palette.js';
import { sfx } from '../core/audio.js';
import { eggsFound, EGGS } from '../game/eggs.js';
import { snowWaits } from '../game/loot.js';

let screen = null;
/** The address of the published game: people in the audience can type it from the screen. */
const site = /^(localhost|127\.|\[|$)/.test(location.hostname) ? 'rradm1rrkaa.github.io/-mmr-'
  : location.host + location.pathname.replace(/(index\.html|\/)$/, '');
const mode = (icon, name, sub, go, cls = '') => btn([pic(icon()), el('span', name, el('small', sub))], go, `mode ${cls}`.trim());

const corners = () => sprite('ui:corners', 16, 16, q => { for (const [x, y] of [[1, 1], [10, 1], [1, 13], [10, 13]]) q.r(x, y, 5, 2,
  C.white); for (const [x, y] of [[1, 1], [13, 1], [1, 10], [13, 10]]) q.r(x, y, 2, 5, C.white); q.out(); });
/** A square with corners: shows by itself whether the game fills the screen. */
export function fullButton() {
  if (!canFull()) return null;
  const b = btn(pic(corners()), () => setFull(!isFull()), 'quiet full', { ariaLabel: 'Во весь экран' });
  return watchFull(b, on => { b.classList.toggle('go', on); b.classList.toggle('quiet', !on);
    b.ariaLabel = on ? 'Выйти из полного экрана' : 'Во весь экран'; });
}
export function openTitle() {
  closeTitle();
  const s = save.story, begun = !!s?.flags.woke;
  const again = () => { closeTitle(); openTitle(); app.scenes.title.dress(); };
  const start = async () => {
    if (!begun) { closeTitle(); goto('story', { fresh: !s }); return; }
    closeTitle();
    goto('story');
  };
  const node = el(`div.screen.title${account() ? '.signed' : ''}${isAdmin() ? '.admin' : ''}`, el('div.left',
    pic(logo(), 'px logo'),
    el('div.modes',
      mode(icons.story, begun ? 'Продолжить историю' : 'История', begun ? `День ${s.day}. 31 декабря, конечно` : 'Вечное 31 декабря',
        start, 'go'),
      mode(icons.run, 'Классический раннер', save.runner.best ? `Рекорд ${fmt(save.runner.best)} м` : 'Беги, прыгай, собирай', () => {
        closeTitle(); goto('runner', { back: 'title' }); }),
      app.scenes.claw && mode(icons.claw, 'Хватайка', `Жетонов: ${save.tokens}`, () => { closeTitle(); goto('claw', { back: 'title' }); }),
      app.scenes.net && mode(icons.net, 'Мультиплеер', 'До четырёх друзей', () => { closeTitle(); goto('net'); })),
    el('div.side',
      btn('Пасс', () => openPass(again), `quiet${passReady() ? ' dot' : ''}`), btn('Шкафчик', () => openLocker(again), 'quiet'),
        btn('Ларёк', () => openShop(again), 'quiet'),
      btn(save.box + save.heroBox + save.rankBox ? `Ящики: ${save.box + save.heroBox + save.rankBox}` : 'Ящики', () => openCrates(again),
        `quiet${save.box + save.heroBox + save.rankBox ? ' dot' : ''}`),
      btn(`Книжка: ${percent()}%`, () => openBook(again), `quiet${save.book.unread ? ' dot' : ''}`), btn('Настройки',
        () => openSettings(again), 'quiet'),
      !begun && save.fork ? btn('Другая концовка', () => { save.story = JSON.parse(JSON.stringify(save.fork)); closeTitle();
        goto('story'); },
        'warm') : null,
      begun ? btn('С начала', async () => { if (await confirmBox('Начать историю заново? Герои, подарки и MMR останутся.', null, 'Нет',
        'Начать')) { closeTitle(); goto('story', { fresh: true }); } }, 'quiet') : null)),
  el('div.top', el('span.coins', pic(gift(0)), fmt(save.gifts)), el('span.coins.rating', pic(item('mmr')),
    fmt(save.mmr), el('span.rank', `· ${rankOf(save.mmr).name}`)),
    btn(isSnowDay() ? 'День снега!' : 'Календарь', () => openCalendar(again), isSnowDay() ? `warm${snowWaits() ? ' dot' : ''}` : 'quiet'),
    btn(el('span', account()?.name || 'Войти'), () => openAccount(again), `${account() ? 'quiet' : 'go'} who`),
    isAdmin() ? btn('Пульт', () => openAdmin(again), 'warm') : null, fullButton()),
  el('div.badge', site ? el('span.lemon', site) : null, el('span', `Концовок найдено: ${Object.keys(save.endings).length} из 3`),
    eggsFound() ? el('span.dim', `Пасхалок: ${eggsFound()} из ${Object.keys(EGGS).length}`) : null));
  screen = ui.show(node, { id: 'title', pause: false });
}
export function closeTitle() { if (screen) { ui.hide(screen); screen = null; } }

export function openPause(host, o = {}) {
  sfx('back');
  const shut = () => ui.hide(s), node = el('div.screen');
  node.append(el('div.panel.snowy.col.pausebox', el('h2', 'Пауза'),
    btn('Дальше', shut, 'go', { 'data-first': '' }), o.again ? btn('Заново', () => { shut(); o.again(); }) : null,
    o.plain ? null : btn('Журнал', () => openJournal()), btn(`Книжка прогресса: ${percent()}%`, () => openBook()),
    isAdmin() ? btn('Пульт показа', () => { shut(); openAdmin(); }, 'warm') : null, btn('Настройки', () => openSettings()),
    btn(o.exit || 'В меню', () => { shut(); if (o.leave) o.leave(); else goto('title'); })));
  const s = ui.show(node, { id: 'pause', back: shut });
}
