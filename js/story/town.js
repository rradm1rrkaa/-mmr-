import { say, ask, think, mine } from '../ui/talk.js';
import { flag, S, gears, memories, nth, days } from './state.js';
import { save } from '../core/save.js';
import { gennady } from '../art/gennady.js';
import { C } from '../art/palette.js';
import { hud } from '../ui/hud.js';
import { view } from '../core/view.js';
import { hintKey } from '../core/input.js';

import { item } from '../art/gear.js';

const G = 640;

// ---- people --------------------------------------------------------------------------------------
async function tik(w) {
  const s = S(), f = s.flags, T = (t, o) => say('tik', t, o);
  if (!f.tik) {
    const a = await ask('tik', 'Стой! Не смотри на башню. Скажи не глядя: который час?', ['23:48, на башне же написано',
      'Полседьмого утра, я только встал'], { keep: true });
    await T(a === 0 ? `Верно. И вчера было 23:48. И позавчера. И ${days(nth() - 1)} назад.` : 'Ага! Утро ты помнишь. Значит, и ' +
      'вчерашнее вспомнишь. Садись, только не садись: холодно.', { keep: true });
    await T('Из механизма вынули три шестерни. Полночь не наступает. День доходит до края, спотыкается и падает обратно в утро.', {
      keep: true });
    for (let left = ['Где искать шестерни?', 'Почему ты говоришь это мне?', 'Кто их вынул?']; left.length;) {
      const n = await ask('tik', left.length === 3 ? 'Спрашивай. Время есть. У нас его теперь неприлично много.' : 'Что ещё?', [...left,
        'Всё понятно'], { keep: true });
      if (n >= left.length) break;
      const q = left.splice(n, 1)[0];
      if (q[0] === 'Г') { await T('Одну унесли в архив за лесом. Вторую в шахту «Комментарии», оттуда ругань и грохот. А третья…', {
        keep: true }); await T('Третью я слышу по ночам. Тикает под землёй. Где-то возле твоего дома. Точнее, под чужим.', {
        keep: true }); }
      if (q[0] === 'П') await T('Потому что все остальные забывают. Помнят четверо: ты, я, пингвин Геннадий и тот, кто шестерни ' +
        'забрал. Пингвин отпадает: у него лапки.', { keep: true });
      if (q[0] === 'К') await T('Он знал, какие брать. Чужой бы взял блестящие. А этот взял нужные. Так разбирают часы, которые сам ' +
        'когда-то заводил.', { keep: true });
    }
    const n = await ask('tik', 'С пустыми руками не пущу. Выбирай: сувениры с витрины, но бьют по-настоящему.',
      ['Мандариномёт: в упор и наповал', 'Сосулькострел: насквозь и далеко'], { keep: true });
    f.gun = ['mandarin', 'icicle'][n];
    w.host.giveArm(f.gun);
    await T('Заряды кончатся, вещь рассыплется. Найдёшь другую: город за четыреста дней оброс оружием, как шуба катышками.', {
      keep: true });
    await T('И про соседа. Я его лет двадцать знаю. Но хоть убей, не вспомню, кем он работал.');
    hud.toast(`${hintKey('journal') || 'Журнал'}: все дела по порядку, не только то, что в цели`, item('page'));
    flag('tik');
    s.today.gun = 1;
    w.host.quest('Тик-Тихоныч: найди три шестерни');
    return;
  }
  // A new day begins with empty hands on any page of the story, also when all the gears are found.
  if (!s.today.gun) { s.today.gun = 1; await T(`Опять ты, и опять с пустыми руками. День ${s.day}-й. Держи, у меня их ящик.`, {
    keep: gears() >= 3 }); w.host.giveArm(f.gun || 'mandarin'); if (gears() < 3) return; }
  if (gears() >= 3) {
    await T('Три! Все три! Слышишь? Башня вдохнула. Иди наверх, пока она не передумала.', { keep: true });
    await T(memories() === 5 ? 'И знаешь… я вспомнил, кем он работал. Он работал праздником.' : `Если успеешь, пособирай ещё память. У ` +
      `тебя ${memories()} из 5. Часы можно завести и так, а вот людей…`);
    return;
  }
  const lines = [
    `Шестерён: ${gears()} из 3. Не торопись, у нас вечность. Но лучше поторопись.`,
    'Мои усы показывают 23:48. Это не укладка, это симптом.',
    'Днём часы молчат. А в 23:48 башня вздыхает. Как человек, который передумал.',
    s.gears.b ? 'Шахта притихла. Говорят, там теперь даже спасибо пишут.' : 'В шахту без лома не суйся: заколочено. У бабы Нюры лом ' +
      'есть, но она за просто так не даст.',
  ];
  await T(lines[(s.talkN = (s.talkN || 0) + 1) % lines.length]);
}

async function nyura(w) {
  const s = S(), f = s.flags, T = (t, o) => say('nyura', t, o);
  if (!f.nyura && f.catFound) {
    flag('nyura'); f.nyuraKind = true;
    await say('floppa', 'Мр.', { name: 'Шлёпа', keep: true });
    await T('Шлёпушка! А я только собралась людей просить, чтоб нашли. Ты его сам, без просьбы? Золотой человек!', { keep: true });
    s.items.crowbar = 1;
    w.host.gain('crowbar', 'Лом бабы Нюры');
    await T('Держи лом, дедов. Им хоть дверь, хоть судьбу. И заходи по утрам: какао на тебя варить буду.');
    w.host.reload();
    return;
  }
  if (!f.nyura) { await T('Ой, милок, беда! Шлёпа мой пропал, рыжий, большой, наглый. Второй день нету. Или четырёхсотый, я сбилась.', {
    keep: true });
    const n = await ask('nyura', 'Найди, а? Он тепло любит и чтоб светилось. В лес побежал, я по следам видела.', ['Найду вашего Шлёпу',
      'А что мне за это будет?'], { keep: true });
    f.nyuraKind = n === 0;
    await T(n === 0 ? 'Золотой ты мой! Лом тебе отдам, дедов. Им хоть дверь, хоть судьбу.' : 'Ишь, деловой. Лом отдам, дедов. И ' +
      'подарков отсыплю. Но пирожков не жди.', { keep: true });
    await T('Там в лесу холм, а под холмом пещера светится. Внучка его там рисовала… Какая внучка? О чём это я?');
    await say('me', mine('yes'));
    flag('nyura');
    w.host.quest('Баба Нюра: верни кота Шлёпу');
    return;
  }
  if (f.catFound && !s.items.crowbar) {
    await say('floppa', 'Мр.', { name: 'Шлёпа', keep: true });
    await T('Шлёпушка! Похудел! Нет, показалось. Держи лом, заслужил.', { keep: true });
    s.items.crowbar = 1;
    w.host.gain('crowbar', 'Лом бабы Нюры');
    if (f.nyuraKind) await T('И заходи по утрам: какао на тебя варить буду. Каждый день. Даже если забуду почему.');
    else { save.gifts += 120; await T('Вот тебе сто двадцать подарков, как договаривались. Бухгалтер ты мой.'); }
    w.host.reload();
    return;
  }
  if (f.nyuraKind && s.items.crowbar && !s.today.cocoa) { s.today.cocoa = 1; w.bag.cocoa = (w.bag.cocoa || 0) + 1;
    hud.toast('Какао от бабы Нюры', item('cocoa'));
    await T('Мне приснилось, что ты мне Шлёпу принёс. Просыпаюсь, а он тут! Вот, какао. Сама не знаю, за что.'); return; }
  await T(f.catFound ? ['Сосед-то наш? Хороший мужчина. Ёлки ребятишкам возил. Или это другой был…',
    'Шлёпа на соседский подвал шипит. А потом мурлычет. Вот и пойми.'][s.day % 2] : 'Рыжий такой, большой. Скажешь «Шлёпа», и он не ' +
      'придёт. Но посмотрит.');
}

async function tolik(w) {
  const s = S(), f = s.flags, T = (t, o) => say('tolik', t, o);
  if (s.items.key) { await T(f.tolikTruth ? 'Я ему больше лёд не вожу. Сам пусть. А то как-то… не по-человечески, да?' : ['Лёд, лёд, ' +
    'лёд. Триста кило в день. Он там каток строит?', 'Я ему: «С наступающим!» А он мне: «Не наступит». Нормально?'][s.day % 2]); return; }
  if (s.items.bag) {
    await T('Сумка! Моя! Тёплая ещё! Проси что хочешь. Кроме сумки.', { keep: true });
    const n = await ask('tolik', 'Соседу я каждый день лёд вожу, у меня и ключ от его двери есть. Нужен?', ['Дай ключ',
      'Дай ключ. И подумай, кому нужен лёд в подвале'], { keep: true });
    if (n === 1) { f.tolikTruth = true; await T('Слушай… А ведь там внизу кто-то поёт. Тоненько. Я думал, холодильник.', { keep: true }); }
    s.items.key = 1; s.items.bag = 0;
    w.host.gain('key', 'Ключ от дома соседа');
    await T('Он ключи от всего прячет в комод, к носкам. Видел, когда лёд заносил. Только я тебе ничего не говорил.');
    w.host.quest('Проникнуть в дом соседа');
    return;
  }
  if (!f.tolik) {
    await T('Привет! Ты не видел сумку? Жёлтая, термо, пять звёзд из пяти. Вороны утащили! Прямо с самоката!', { keep: true });
    await T('Унесли в лес, на самые верхушки. Там лесенки от старой базы отдыха, но я высоты боюсь. И ворон. И леса.', { keep: true });
    const n = await ask('tolik', 'Без сумки я соседу лёд не довезу, а он злой, когда тает.', ['Достану твою сумку',
      'Зачем соседу лёд зимой?'], { keep: true });
    await T(n === 0 ? 'Ты лучший! Пять звёзд! Шесть!' : 'Не спрашивал. Чаевые хорошие. Но льдом. Достань сумку, а?');
    await say('me', mine('yes'));
    flag('tolik');
    w.host.quest('Толик: сними термосумку с деревьев');
    return;
  }
  await T('Лес направо. Смотри вверх. Где ворон больше, там и сумка.');
}

async function kid() {
  const s = S(), f = s.flags;
  if (!f.kid) {
    flag('kid'); flag('hint_paper');
    await say('kid', 'Привет! Я Деду Морозу письмо бросил. В ящик к соседу. Сам не знаю почему, рука бросила.', { keep: true });
    await say('kid', 'А ещё газету с ним на крышу панельки унесло! Там фотка была. Я на балконы залез, а выше ростом не вышел.');
    return;
  }
  await say('kid', s.memory.paper ? 'Ты достал газету?! А почему там снегурочка на нашего соседа похожа? То есть наоборот!' : ['Газета ' +
    'всё ещё на крыше! Прыгай по балконам!', 'Мы лепим снеговика каждый день. А утром его нет. А руки помнят.',
    'Если загадать желание в 23:48, оно зависнет. Я проверял.'][s.day % 3]);
}
async function streamer(w) {
  const s = S();
  const n = await ask('streamer', ['Чат, у нас гость! Одиннадцать зрителей, десять из них я. Чего хотел?',
    `Чат, он опять пришёл! Или впервые? Чат говорит: «${nth()}-й».`][Math.min(1, s.day - 1)], ['Как работает автомат?',
    'Что слышно в городе?', 'Просто мимо шёл'], { keep: true });
  if (n === 0) await say('streamer',
    'Хватайка честная: взял по центру, донесёт. С краю, соскользнёт. Я потратила сорок жетонов и нервную систему.');
  if (n === 1) flag('hint_log');
  if (n === 1) await say('streamer',
    'Я клип сняла: «Салют-7» выносит треснувшую стену. В шахте такая есть, за ней что-то пищит, как старая игра. Лайк поставишь?');
  if (n === 2) { await say('streamer', 'Подпишись хоть!'); w.sfx('beep'); }
}
async function janitor() {
  const s = S();
  const n = (s.day - 1 + (s.jan = (s.jan || 0) + 1)) % 5;
  if (n === 1) flag('hint_paper');
  await say('janitor', ['Мету снег. Вчера тут мёл. И завтра буду. А снегу всё равно, у него отпуска нет.',
    'Газету вчера ветром на крышу панельки утащило. На первой полосе наш сосед, только моложе и в красном. По балконам туда, что ли, ' +
      'лезть…',
    'Следы видел: от соседа к башне. Большие. А рядом маленькие, детские. А детей у него нету.',
    'Он мне раньше каждый Новый год конфеты приносил. Мешком. Кто с мешком-то ходит?',
    'Ночью в 23:48 мигнёт всё, и опять утро. Я уж и метлу не ставлю: всё равно в руках окажется.'][n]);
}
async function gena(w) {
  const s = S(), f = s.flags;
  if (!f.gena) {
    flag('gena');
    await say('gennady', `О. Здороваемся ${nth()}-й раз. Ты каждый раз смешно удивляешься, что я пингвин.`, { keep: true });
    await say('gennady', 'Геннадий. Ларёк. Помню все дни, и ни один не отличается ассортиментом. Кроме скидки.', { keep: true });
  }
  const why = s.lastWhy;
  const plain = ['Слушаю. Не перебиваю. Я вообще редко моргаю.', 'Бери что-нибудь. Завтра товар вернётся, а подарки нет.',
    'Сегодня 31 декабря. Удивлён? Я тоже нет.'][s.day % 3];
  const mock = why && s.today.genaWhy === undefined;
  const hello = mock ? `Вчера тебя победил ${why}. Я бы на твоём месте никому не рассказывал.` : plain;
  s.today.genaWhy = 1;
  const n = await ask('gennady', hello, ['Покажи товар', 'Продай подсказку (40 подарков)', 'Кто наш сосед?', 'Ничего, просто смотрю']);
  if (n === 0) w.host.shop();
  if (n === 1) { if (save.gifts < 40) await say('gennady', 'Сорок. Подсказка для бедных: копи.'); else { save.gifts -= 40;
    w.sfx('gold'); await say('gennady', hint(s)); } }
  if (n === 2) await say('gennady',
    memories() >= 3 ? 'Ты уже почти сам сказал. Красная подкладка, мешок, олени в отпуске. Дальше без меня, у меня профессиональная ' +
      'этика.' : ['Покупает лёд. Зимой. Я продаю, я не осуждаю.', 'Раньше он улыбался. Это видно по морщинам: они вверх, а рот вниз.',
      'Он помнит все дни, как и я. Но я в них торгую, а он в них прячется.'][s.day % 3]);
}
/** Paid hints are the second or third pointer to every riddle. */
function hint(s) {
  const f = s.flags, m = s.memory;
  if (!f.tik) return 'Иди к башне. Там старик с усами на 23:48.';
  if (!m.photo) f.hint_photo = 1;
  if (!m.photo) return 'Ковёр на стене это не декор. Это дверца. Посмотри на него дважды.';
  if (!s.gears.a) return 'Архивный душнила прячется за книгами. Сбей книги, потом спорь. А лучше согласись: он этого не переносит.';
  if (!f.catFound) return 'Кот там, где светится. В лесу холм, в холме дыра. Кот в дыре.';
  if (!m.drawing) f.hint_drawing = 1;
  if (!m.drawing) return 'В пещере есть стена, сквозь которую дует. Стены не дуют.';
  if (!s.gears.b) return 'Тролль не выносит трёх вещей: тишины, сосулек с потолка и когда его не кормят.';
  if (!m.log) f.hint_log = 1;
  if (!m.log) return 'Салют-7 ломает треснувшие стены. В шахте одна такая. За ней динозавр. Я предупредил.';
  if (!f.cellar) return 'Три запора: доски под лом, замок под ключ из комода, а код… на всех часах города одно и то же время. Удобно, ' +
    'правда?';
  if (!m.paper) f.hint_paper = 1;
  if (!m.paper) return 'Лучший вид на город с крыши панельки. И лучшая пресса тоже там.';
  if (!m.letter) f.hint_letter = 1;
  if (!m.letter) return 'Чердак соседа. Письмо. Он его перечитывает и плачет. Ледяшками.';
  return 'Ты знаешь уже больше меня. Верни сорок… хотя нет, это я должен. Не верну.';
}

// ---- the neighbour outdoors: the first strange thing the player sees ------------------------------
function neighborScene(L, s) {
  if (s.flags.sawDed || s.flags.cellar) return;
  L.npc('ded', 1075, { look: false, dir: -1, frame: 'idle', sayT: 0, tick(w, n, dt) {
    const me = w.me;
    if (n.away) return;
    if (!n.go && me && me.x < 1420 && w.t > 0.8) { n.go = 1; n.say = 'Рано. Ещё рано.'; n.sayT = 2.4; n.dir = 1; n.wait = 1.7; }
    // The picture shows both the hero's door and the cellar until the neighbour is gone.
    if (n.go && me.x < 1440) w.camTo = { x: view.vw > 560 ? 1130 : n.x + 40, y: me.y, slow: 3 }; else if (w.camTo) w.camTo = null;
    if (n.go === 1 && (n.wait -= dt) <= 0) { n.go = 2; n.dir = -1; }
    if (n.go === 2) { n.x -= 62 * dt; n.frame = `run_${Math.floor(n.t * 6) % 4 + 1}`; if (n.x < 902) { n.away = true; w.later(0.9, () => {
      w.camTo = null; }); w.sfx('door', n.x);
      for (let i = 1; i < 4; i++) w.later(0.35 * i, () => w.sfx('lock', 900)); flag('sawDed'); w.later(1.2,
      () => think(mine('neighbor'))); } }
  } });
  // The ice is the whole point of the scene: it slides behind him on a rope and nothing covers it.
  L.draw = (cx, fr, w) => {
    const n = w.npcs.find(q => q.id === 'ded');
    if (!n || n.away) return;
    const x = Math.round(n.x) + 34, y = Math.round(n.y) - 30;
    fr.fillStyle = C.line; fr.fillRect(x - 25, y + 11, 10, 2); fr.fillRect(x - 17, y - 2, 38, 32);
    fr.fillStyle = '#9fdcf0'; fr.fillRect(x - 15, y, 34, 28);
    fr.fillStyle = '#6fb9d8'; fr.fillRect(x - 15, y + 20, 34, 8); fr.fillRect(x + 11, y, 8, 28);
    fr.fillStyle = C.white; fr.fillRect(x - 15, y, 34, 4); fr.fillRect(x - 11, y + 8, 3, 9); fr.fillRect(x - 6, y + 8, 2, 5);
  };
}

export default {
  /** Late in the evening those who have nothing more to ask go home. It happens out of sight. */
  update(scene, w) {
    const late = S().hour > 21;
    for (const n of w.npcs) if (n.home && !!n.away !== late && !n.quest?.() && Math.abs(w.me.x - n.x) > view.vw * 0.7) n.away = late;
  },
  meta: s => ({ name: 'Тихие Ёлки', w: 4920, h: 800, sky: 'town', skyY: 440, music: 'town', snow: s.day % 4 === 3 ? 1.5 : 0.9, wind: 18,
    time: true, sub: '31 декабря. Опять.' }),
  build(L, s) {
    const f = s.flags;
    L.birds = [540, 1440, 1960, 2700, 3480, 4170, 4600];
    L.terrain(0, 566, 130, 560, 300, 562, 470, 640, 1560, 640, 1660, 634, 1800, 640, 2980, 640, 3060, 634, 3160, 640, 3560, 640, 3760,
      640, 3940, 606, 4160, 640, 4360, 616, 4560, 640, 4920, 634);
    // West: the mine and the neighbour
    L.solid(-40, 200, 52, 700, 'rock');
    L.prop('mine', 210, 566);
    if (!f.mine) L.prop('planks', 210, 564, { z: 1 });
    L.prop('sign', 380, undefined, { t: 'НЕ ЛЕЗЬ' }); L.prop('fir', 470, undefined, { s: 4, h: 130, w: 78 }); L.prop('barrel', 324);
    if (f.mine) L.door('mine', 210, 562, ['mine', 'in'], 'спуститься в шахту');
    else L.use(210, 562, 'осмотреть доски', async (w) => {
      if (!s.items.crowbar) { await think('Заколочено на совесть. Руками не оторвать, нужен лом. Изнутри кто-то кричит: «ПЕРВЫЙ!»');
        return; }
      flag('mine'); w.sfx('pry'); w.puff(210, 520, 30, C.wood, 160); w.shake(0.3);
        await think('Доски поддались. Из шахты пахнуло спором.'); w.host.reload();
    });
    L.spot('mine', 210, 562);
    L.item('gift', 0, 300, 520); L.item('gift', 0, 330, 512); L.item('gift', 1, 120, 520);
    L.item('arm', 'skate', 92, 540, { ammo: 18, label: 'Конёк-бумеранг' });
    L.prop('letters', 622); L.look(622, G,
      s.day > 2 ? 'Ящик забит письмами. На всех одно: «Деду Морозу». Сосед их не выбрасывает. Просто не открывает.' : 'Почтовый ящик ' +
        'соседа лопается от писем. Все детские. Ни одного счёта.', { label: 'почтовый ящик' });
    L.prop('coat', 560); L.look(560, G,
      'Пальто сушится подкладкой внутрь. Подкладка красная, с белым мехом. Кто-то очень не хочет, чтобы это заметили.', {
      label: 'пальто на верёвке', r: 28 });
    L.prop('neighbor', 900);
    L.prop('crate', 700, G + 2); L.prop('crate', 736, G + 2); L.prop('crate', 736, G - 28);
    L.plat(684, 610, 34, 'none'); L.plat(720, 580, 34, 'none'); L.plat(738, 512, 52, 'snow'); L.plat(744, 462, 52, 'none'); L.plat(872,
      436, 60, 'none'); L.plat(796, 432, 40, 'none'); L.plat(838, 396, 34, 'none');
    L.look(980, G, 'Ледяные кубы ровными рядами. На каждом бирка: «Подвал. Не ронять».', { label: 'лёд', r: 26 });
    L.prop('ice', 990); L.prop('ice', 1030); L.prop('ice', 1010, G - 28);
    L.prop('sleigh', 1160); L.look(1160, G,
      'Сани. Настоящие, с золотыми полозьями. Под снегом надпись: «…ороз и Ко». Ремни на девятерых. На девятерых кого?', {
      label: 'сани под снегом' });
    L.prop('fence', 500, undefined, { c: '#4a4468', s: 3 }); L.prop('fence', 1090, undefined, { c: '#4a4468', s: 5 });
    L.spot('house', 900, G).spot('hole', 800, G);
    if (s.items.key) L.door('house', 900, G, ['house', 'door'], 'открыть ключом');
    else L.use(900, G, 'дверь соседа', async (w) => { w.sfx('lock');
      await think(['Три замка и табличка «Не беспокоить». Изнутри слышно, как кто-то поёт. Тоненько.', mine('lock')][s.day % 2]); });
    L.door('attic', 900, 436, ['house', 'attic'], 'пролезть в чердачное окно');
    const hole = L.solid(798, 604, 26, 40, 'brick', { crack: true, off: !!f.hole, onBreak: w => { flag('hole'); w.host.reloadUses(); } });
    hole.off = !!f.hole;
    L.use(810, G, f.hole ? 'лезть в угольный люк' : 'осмотреть люк', async (w) => { if (S().flags.hole) w.host.travel('house', 'hole');
      else await think('Угольный люк заложен кирпичом. Кладка треснула: хороший взрыв её уговорит.'); }, { r: 38 });
    neighborScene(L, s);

    // The hero's street
    L.prop('home', 1360); L.door('home', 1358, G, ['home', 'door'], 'войти домой', { h: 122 });
    L.prop('post', 1236); L.prop('lamp', 1196); L.prop('lamp', 1520); L.prop('fir', 1488, undefined, { s: 7, h: 110, w: 66 });
    L.look(1236, G, s.day === 1 ? 'Квитанция за отопление: ул. Династиевская, 31. Дата: 31 декабря. Оплатить до: 31 декабря.' : 'Та же ' +
      'квитанция. Ты её вчера ' +
      'выбросил. И позавчера.', { label: 'почта', r: 22 });
    L.prop('busstop', 1600); L.look(1600, G, 'Автобус будет в 23:49. То есть никогда.', { label: 'расписание' });
    drift(L, 1690); L.tip(1690, 'Сугроб: держи {use}, чтобы набрать снарядов', { if: () => { const q = L.world?.me.slots[0]; return !S()
      .flags.scooped && q?.kind === 'snow' && q.ammo < 8; } });
    L.prop('car', 1820); L.prop('lamp', 1900);
    if (f.note) L.foe('snowball', 1940); L.tip(1590, 'Целься мышкой, {fire} стреляет', { r: 300, if: () => !S().flags.tik && !!S()
      .flags.sawDed, touch: '{fire} целится сам. Тяни от кнопки, чтобы целиться рукой', pad: 'Целься правым стиком, {fire} стреляет' });
    L.gifts(1560, 590, 4, 24, 26); L.gifts(1784, 566, 3, 24, 10);

    // The square
    L.prop('garland', 2020, 520, { w: 220 }); L.prop('garland', 2300, 520, { w: 220 });
    L.prop('lamp', 2176, undefined, { z: 0 }); L.prop('kiosk', 1996); L.prop('citytree', 2270); L.prop('claw', 2116); L.prop('bench',
      2400); L.prop('lamp', 2440);
    L.npcs.push({ id: 'gennady', x: 1996, y: G - 36, talk: gena, verb: 'к Геннадию', tall: 126, look: false, sheet: null, scale: 0.7,
      draw(cx, st,
      n) { cx.drawImage(gennady(n.t % 4 < 0.12 ? 1 : n.talking ? 2 : 0), 0, 0, 50, 46, n.x - 25, n.y - 50, 50, 46); } });
    L.use(2116, G, 'сыграть в хватайку', w => w.host.claw(), { r: 26 });
    L.npc('streamer', 2180, { talk: streamer, route: h => (h < 14 ? [2160, 2200] : h < 19 ? [2040, 2080] : [2226, 2290]) });
    L.npc('kid', 2360, { talk: kid, home: true, route: h => (h < 11 ? [2340, 2380] : h < 17 ? [2220, 2310] : [2350, 2400]),
      quest: () => (!S().flags.kid ? '!' : '') });
    L.prop('snowman', 2336, undefined, { wave: 1 }); L.use(2270, G, 'ёлка', async () => {
      s.tree = (s.tree || 0) + 1;
      if (s.tree >= 3) egg('tree');
      await think('Городская ёлка. Гирлянда мигает в ритме 23… 48… 23… 48…');
    }, { look: true });
    L.gifts(2210, 566, 4, 26, 34, 1);

    L.tip(2140, '{hands}: убрать всё из рук. Так бежишь быстрее', { r: 230, if: () => !S().flags.hands && !!S().flags.tik && S().day < 4,
      touch: 'Кнопка «Оружие» меняет его или убирает из рук. С пустыми руками бежишь быстрее',
        pad: '{swap}: сменить оружие или убрать его. Так бежишь быстрее' });

    // The tower and the gym
    L.prop('clock', 2640); L.prop('lamp', 2530); L.prop('lamp', 2750); L.prop('bench', 2790);
    L.npc('tik', 2566, { talk: tik, route: () => [2552, 2582], quest: () => (!S().flags.tik ? '!' : gears() >= 3 && !S()
      .flags.tower ? '?' : '') });
    L.spot('tik', 2566).spot('nyura', 3170).spot('tolik', 3650);
    if (gears() >= 3 || f.tower) L.door('tower', 2640, G, ['tower', 'in'], f.tower ? 'войти в башню' : 'вставить шестерни');
    else L.use(2640, G, 'дверь башни', () => think(`Дверь башни. В замке три гнезда под шестерни. Заполнено: ${gears()}.`));
    L.spot('tower', 2640, G);
    L.npc('janitor', 2860, { talk: janitor, route: h => (h < 11 ? [2820, 2910] : h < 16 ? [2440, 2520] : h < 21 ? [1870, 1950] : [2790,
      2880]) }); L.prop('drift', 2894, undefined, { z: 1 });
    L.prop('gym', 3010); L.door('gym', 3010, G, ['gym', 'in'], 'зайти в зал');

    // The panel block
    L.prop('panel', 3340); L.plats.push({ x: 3306, y: G + 4 - 470 + 371, w: 82, style: 'none', dx: 0, dy: 0 });
    for (const [x, y] of [[3262, 306], [3420, 306], [3340, 222], [3262, 474], [3420, 474]]) L.prop('garland', x, y, { w: 150 });
    L.prop('bench', 3190); L.prop('lamp', 3120); L.npc('nyura', 3170, { talk: nyura, home: true, route: () => [3150, 3200],
      quest: () => (!S().flags.nyura ? '!' : S()
      .flags.catFound && !S().items.crowbar ? '?' : '') });
    if (s.items.crowbar) L.npc('floppa', 3214, { verb: 'погладить Шлёпу', talk: async (w) => { w.sfx('meow'); await say('floppa', ['Мр.',
      'Мр-р. (Кот смотрит на дом соседа и вздыхает.)', 'Шлёп.'][s.day % 3], { name: 'Шлёпа' }); } });
    L.gifts(3260, 440, 2, 24, 0); L.gifts(3392, 440, 2, 24, 0); L.gifts(3322, 356, 2, 24, 0, 1); L.gifts(3256, 272, 2, 24, 0);
      L.gifts(3392, 272, 2, 24, 0, 1);
    if (!s.memory.paper) { L.use(3440, 194, 'поднять газету', w => { w.host.remember('paper'); w.host.reloadUses(); }); L.item('page',
      'page', 3440, 180, { deco: true, wait: true }); }
    L.item('arm', 'salute', 3250, 178, { ammo: 6, label: 'Салют-7' });
    L.look(3346, 194, 'Город отсюда как игрушечный. У соседа светятся чердак и подвал. А посередине темно.', {
      label: 'посмотреть на город', r: 26 });

    // East: the courier and the road to the forest
    L.prop('barrel', 3586); L.prop('lamp', 3700); L.prop('sign', 3780, undefined, { t: 'ЛЕС', dir: 1, tx: 20 });
    L.npc('tolik', 3650, { talk: tolik, route: h => (h < 15 ? [3630, 3690] : [3600, 3660]), quest: () => (!S().flags.tolik ? '!' : S()
      .items.bag ? '?' : '') });
    for (const [x, h, k] of [[3830, 140, 1], [3910, 120, 2], [4040, 150, 3], [4240, 130, 4], [4300, 160, 5], [4470, 140, 6], [4620, 170,
      7], [4720, 130, 8], [4860, 180, 9]]) L.prop('fir', x, undefined, { s: k, h, w: Math.round(h * 0.6) });
    L.prop('bench', 4120); L.prop('sled', 4200); L.prop('bush', 4400); drift(L, 4090);
    if (f.note) { L.foe('penguin', 4020); L.foe('snowball', 4260); L.foe('crow', 4320, 470); if (f.tik) L.foe('mine', 4520);
      if (s.day > 1) L.foe('gunner', 4640); }
    L.gifts(3920, 540, 5, 24, 30); L.gifts(4330, 560, 4, 24, 20, 1);
    L.item('arm', 'sparkler', 4440, undefined, { ammo: 150, label: 'Бенгальский огонь' });
    L.door('forest', 4880, L.groundAt(4880), ['forest', 'west'], 'идти в лес');
    L.look(4560, G, 'Следы: вороньи, самокатные и одни большие, как у валенок. Туда ведут. Обратно не ведут.', { label: 'следы', r: 26 });
    if (s.day > 1) { const k = s.day % 3; if (k === 0) L.prop('snowman', 1440); else if (k === 1) { L.prop('fence', 1440, undefined, {
      s: 9 }); L.prop('notches',
      1440, G - 8, { z: 1 }); } else L.prop('snownote', 1444, G + 20, { z: 1 }); }
    if (s.day > 1) L.look(1440, G, ['Во дворе снеговик. Точно такой же, как вчера. С той же вмятиной.',
      `На заборе засечки пятёрками. Пятёрок ${Math.floor(nth() / 5)} и ещё ${nth() % 5}. Почерк… то есть нож мой.`,
        'Кто-то дописал на снегу: «привет, это снова ты».'][s.day % 3], {
      label: 'странность', r: 22 });
  },
};
/** A drift gives base ammunition while the action key is held. */
export function drift(L, x, y) {
  L.prop('drift', x, y === undefined ? undefined : y + 3, { z: 1 });
  L.use(x, y ?? L.groundAt(x), 'набрать снега', (w, h) => {
    if (h.refill(3)) { w.sfx('scoop', x); w.puff(x, (y ?? L.groundAt(x)) - 12, 5, C.white, 60); if (!S().flags.scooped) { flag('scooped');
      think(mine('snow')); } } else if (!w.fullTip
      || w.t > w.fullTip) { w.fullTip = w.t + 2; w.pop(x, (y ?? L.groundAt(x)) - 50, 'Полно!', C.mint); }
  }, { hold: true, r: 40 });
}
