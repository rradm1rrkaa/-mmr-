/** Everything a player can own. `rare` decides the chance to drop, `cost` the price in the shop. */
export const HATS = {
  santa: { name: 'Шапка Деда Мороза', rare: 'super', cost: 1260, about: '+5 к скорости. Раз в 8 секунд спасает от удара моба.' },
  ushanka: { name: 'Ушанка', rare: 'rare', cost: 780, about: '+1 сердце. Уши можно опустить, но никто не опускает.' },
  cap: { name: 'Кепка', rare: 'rare', cost: 780, about: '+1 к силе. Козырёк для уверенности.' },
  crown: { name: 'Корона', rare: 'myth', cost: 4500, about: 'Подарки считаются вдвое. Быть монархом выгодно.' },
};
export const PETS = {
  penguin: { name: 'Пингвинёнок', rare: 'common', cost: 480, about: 'Кидает во врагов снежки.' },
  kitten: { name: 'Котёнок', rare: 'common', cost: 480, about: 'Приносит подарки издалека.' },
  fox: { name: 'Лисёнок', rare: 'rare', cost: 840, about: '+3 к скорости.' },
  ghost: { name: 'Снежный дух', rare: 'super', cost: 1380, about: 'Понемногу лечит.', fly: true },
  dragon: { name: 'Дракоша', rare: 'epic', cost: 2700, about: 'Поджигает врагов рядом.', fly: true },
  deer: { name: 'Оленёнок', rare: 'epic', cost: 2700, about: '+1 сердце, рывок готов быстрее.' },
  robo: { name: 'Робо-куб', rare: 'myth', cost: 4500, about: 'Стреляет и раз в 14 секунд ставит щит.', fly: true },
  dino: { name: 'Хрома-Дино', rare: 'chroma', cost: 15600, about: '+1 к силе и четверть MMR сверху.' },
};
export const BOARDS = {
  plywood: { name: 'Фанера', rare: 'common', cost: 420, about: '10 секунд скорости. Ловит один удар.' },
  edge: { name: 'Ледяной кант', rare: 'super', cost: 1380, about: 'Морозит всех, кого заденет.' },
  rocket: { name: 'Ракета-борд', rare: 'epic', cost: 2700, about: 'Таранит. На прощание взрывается.' },
  aurora: { name: 'Северное сияние', rare: 'legend', cost: 7800, about: 'Морозит, таранит, взрывается. Всё сразу.' },
};
export const SHOES = {
  valenki: { name: 'Валенки', rare: 'common', cost: 420, about: 'Тихий шаг: сосед слышит вдвое хуже.' },
  kicks: { name: 'Кроссы', rare: 'rare', cost: 840, about: '+3 к скорости.' },
  springs: { name: 'Пружины', rare: 'super', cost: 1380, about: 'Прыжок выше на четверть.' },
  magnets: { name: 'Магниты', rare: 'super', cost: 1380, about: 'Подарки летят к тебе сами.' },
  golden: { name: 'Золотые коньки', rare: 'legend', cost: 7800, about: '+4 к скорости, рывок вдвое чаще.' },
};
export const USABLES = {
  mandarin: { name: 'Мандарин', cost: 30, about: '+20 здоровья' },
  cocoa: { name: 'Какао', cost: 70, about: '+50 здоровья' },
  energy: { name: 'Энергетик', cost: 60, about: 'Скорость и темп стрельбы на 10 с' },
  pelmeni: { name: 'Пельмени', cost: 80, about: 'Урон ×2 на 10 с' },
  plaid: { name: 'Плед', cost: 75, about: 'Щит: поглощает 60 урона' },
  petard: { name: 'Петарда', cost: 45, about: 'Взрыв и шум: отвлекает' },
  frost: { name: 'Мороз-граната', cost: 75, about: 'Замораживает на 3 с' },
};
/** Weapon balance. dmg is per hit, rate is shots per second, sum is computed in tests and shown in docs. */
export const ARMS = {
  snow: { name: 'Снежки', mag: 30, dmg: 8, rate: 3.4, speed: 430, g: 420, role: 'всегда под рукой' },
  java: { name: 'Строки Java', mag: 10, dmg: 9, rate: 3, speed: 380, g: 0, role: 'случайный эффект, компилируются сами' },
  mandarin: { name: 'Мандариномёт', mag: 14, dmg: 6, pellets: 6, rate: 1.6, speed: 470, g: 300, role: 'в упор и отбросить' },
  salute: { name: 'Салют-7', mag: 6, dmg: 60, blast: 62, rate: 0.9, speed: 360, g: 40, role: 'толпа и треснувшие стены' },
  icicle: { name: 'Сосулькострел', mag: 12, dmg: 32, rate: 1.5, speed: 640, g: 60, role: 'насквозь, по одной линии' },
  sparkler: { name: 'Бенгальский огонь', mag: 150, dmg: 3, rate: 18, speed: 260, g: 90, role: 'вплотную, поджигает' },
  garland: { name: 'Гирлянда-разрядник', mag: 16, dmg: 22, rate: 1.9, role: 'сама находит три цели' },
  mic: { name: 'Золотой микрофон', mag: 9, dmg: 34, rate: 1.1, speed: 330, role: 'сносит снаряды и отталкивает' },
  skate: { name: 'Конёк-бумеранг', mag: 18, dmg: 20, rate: 1.9, speed: 420, role: 'бьёт туда и обратно, из-за угла' },
  blower: { name: 'Снегоуборщик', mag: 130, dmg: 5, rate: 12, speed: 480, g: 160, role: 'держать на расстоянии, замедляет' },
};
export const GUNS = Object.keys(ARMS).filter(k => k !== 'snow' && k !== 'java');
