import { el, btn, fill, windowOf, confirmBox, ui } from './dom.js';
import { account, pack, replace, save, signOut, unpack } from '../core/save.js';
import { driveReady, enterByCode, forgetGoogle, google, googleButton, googleReady } from '../core/account.js';
import { auto, link, linked, own, pull, push } from '../core/cloud.js';
import { percent } from '../game/book.js';
import { fmt, span } from '../core/util.js';
import { sfx } from '../core/audio.js';

const brief = s => `наиграно ${span(s.played)}, подарков ${fmt(s.gifts)}, концовок ${Object.keys(s.endings).length} из 3`;
/** A new account means another save: the page starts again with it. */
const again = () => location.reload();
/** Nothing to lose here yet: a new device simply takes what is brought to it. */
const empty = () => save.played < 60 && !save.story;

export function openAccount(back) {
  const body = el('div.col'), note = el('p.lemon', { role: 'status' });
  const tell = text => { note.textContent = text; };
  /** Two different saves: nothing is thrown away without a question. Esc changes nothing and gives null. */
  const choose = (other, where) => new Promise(ok => {
    const end = v => { ui.hide(s); ok(v); }, s = ui.show(el('div.screen', el('div.panel.snowy.col', { style: { maxWidth: '640px' } },
      el('h2', 'Какой прогресс оставить?'), el('p', `${where}: ${brief(other)}.`), el('p', `Здесь: ${brief(save)}.`),
      el('p.dim', 'Второй будет заменён, вернуть его не получится.'), el('div.row', btn(where, () => end('other')),
        btn('Здешний', () => end('here'), 'go', { 'data-first': '' }), btn('Отмена', () => end(null), 'quiet')))), {
      back: () => end(null) });
  });
  async function drive() {
    try {
      tell('Связываюсь с Google Диском…');
      await link();
      const other = await pull();
      const keep = own(other) ? 'here' : empty() ? 'other' : await choose(other, 'На Google Диске');
      if (keep === null) { tell('Ничего не изменилось.'); return; }
      if (keep === 'other') { replace(other); again(); return; }
      await push();
      auto();
      sfx('quest');
      render();
      tell('Прогресс на Google Диске. Пока игра открыта, он сохраняется туда сам каждую минуту.');
    } catch (e) { sfx('deny'); tell(e.message); }
  }
  function toFile() {
    const url = URL.createObjectURL(new Blob([pack()], { type: 'application/json' }));
    el('a', { href: url, download: 'mmr-exe-progress.json' }).click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    tell('Файл с прогрессом сохранён. Открой его здесь же на другом устройстве.');
  }
  const picker = el('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: async () => {
    const f = picker.files[0], other = f && f.size < 2e6 ? unpack(await f.text()) : null;
    picker.value = '';
    if (!other) { sfx('deny'); tell('Это не файл прогресса mmr.exe.'); return; }
    if (empty() || await choose(other, 'В файле') === 'other') { replace(other); again(); } else tell('Прогресс остался прежним.');
  } });
  const move = () => el('div.col.line', el('b.lemon', 'Перенести на другое устройство'),
    el('p', 'Сохрани прогресс в файл, перешли его себе и открой в этом же окне на телефоне или другом компьютере.'),
    el('div.row', btn('Сохранить в файл', toFile), btn('Открыть файл', () => picker.click()), picker));

  function render() {
    const who = account();
    if (who) {
      fill(body, el('div.row', el('h3.mint', who.name), who.admin ? el('span.lemon', 'аккаунт ведущего') : null),
        el('p', `Прогресс этого аккаунта сохраняется сам: игра пройдена на ${percent()}%, ${brief(save)}.`),
        driveReady(who) ? el('div.col.line', el('b.lemon', 'Google Диск'),
          el('p', 'Прогресс можно держать в скрытой папке игры на твоём Диске и продолжать на любом устройстве. Других файлов игра не ' +
            'видит.'),
          el('div.row', btn(linked() ? 'Сохранить сейчас' : 'Связать с Google Диском', drive, 'go'))) : null,
        move(), note,
        btn('Выйти из аккаунта', async () => {
          if (await confirmBox('Выйти? Прогресс аккаунта останется в этом браузере и вернётся при входе.',
          null, 'Остаться', 'Выйти')) { signOut(); forgetGoogle(); again(); } }, 'quiet'));
      if (driveReady(who)) google().catch(() => {}); // loaded in advance, so that the window opens right after the click
      return;
    }
    const spot = el('div.gsi'), code = el('input.field', { maxLength: 40, placeholder: 'Код показа', ariaLabel: 'Код показа',
      autocomplete: 'off', onkeydown: e => { if (e.key === 'Enter') enter(); } });
    const enter = async () => { if (await enterByCode(code.value)) again(); else { sfx('deny'); tell('Такого кода нет.'); } };
    fill(body, el('p', 'Сейчас ты играешь гостем. Прогресс хранится в этом браузере, а при первом входе перейдёт в аккаунт.'),
      googleReady() ? el('div.col.line', el('b.lemon', 'Вход и регистрация через Google'), spot,
        el('p.dim', 'Аккаунт появится сам при первом входе. Игра узнаёт только имя и запоминает отпечаток адреса, саму почту не хранит.'))
        : el('p.dim', 'Вход через Google появится, когда владелец игры подключит его: шаги описаны в readme.'),
      move(),
      el('div.col.line', el('b.lemon', 'Для ведущего показа'), el('div.row', el('div', { style: { flex: '1 1 200px' } }, code),
        btn('Войти по коду', enter))), note);
    if (googleReady()) googleButton(spot, ok => { if (ok) again(); else { sfx('deny'); tell('Войти не получилось. Попробуй ещё раз.'); } })
      .catch(e => tell(e.message));
  }
  render();
  windowOf('Аккаунт', body, { back, id: 'account' });
}
