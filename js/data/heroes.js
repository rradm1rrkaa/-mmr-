/**
 * s = speed, p = power, h = hearts, voice = pitch of the speech blips.
 * The signature move `ult` is charged by hits. With `cd` it is ready again after so many seconds instead, whatever happens in the fight.
 * `sound` is a recording from the folder sounds: it plays once per activation. `cast` is how long the pose of the move is held,
 * `lasts` is how long its power stays, `form` is the second set of pictures that is worn meanwhile.
 */
export const HEROES = {
  teacher: { name: 'Данила', role: 'Преподаватель Java', rare: 'common', s: 20, p: 1, h: 3, png: true, voice: 0.95,
    ult: 'Вызов ИИ-помощника', about: 'ИИ 15 секунд стреляет, лечит и подсказывает. Вместо снежков у Данилы строки Java.' },
  vest: { name: 'MACAN', role: 'За братву и за чай', rare: 'rare', s: 21, p: 1, h: 4, png: true, voice: 0.62,
    ult: 'Брат', about: 'Говорит «Брат», и урон становится втрое больше на 6 секунд.' },
  hoodie: { name: 'madk1d', role: 'Живёт на скорости 180 BPM', rare: 'super', s: 24, p: 1, h: 3, png: true, voice: 1.3,
    ult: 'Турбо-флоу', about: '4 секунды сносит всё на пути.' },
  ogbuda: { name: 'OG Buda', role: 'Ааахъ! Холд он!', rare: 'super', s: 21, p: 2, h: 4, png: true, voice: 0.72, cast: 0.3,
    ult: 'ААХЪ-мет', cd: 4, sound: 'ogbuda1', about: 'Крик из рупора сносит врагов вместе с их снарядами.',
    ult2: 'HOLD-ON-визер', cd2: 7, sound2: 'ogbuda2', about2: 'Слова пробивают всех насквозь и держат на месте.' },
  naruto: { name: 'Наруто Удзумаки', role: 'Не сдаётся никогда', rare: 'super', s: 23, p: 2, h: 4, png: true, voice: 1.25, cast: 0.45,
    ult: 'Расенган', cd: 10, sound: 'naruto', about: 'Шар ветра уносит врага до самой стены, в ту сторону, куда его бросили.' },
  blond: { name: 'Егор Крид', role: 'Поёт даже на морозе', rare: 'epic', s: 22, p: 2, h: 3, png: true, voice: 1,
    ult: 'Второе дыхание', about: 'Пополняет заряды и ускоряет стрельбу на 6 секунд.' },
  akashi: { name: 'Акаши Сейджуро', role: 'Видит на ход вперёд', rare: 'epic', s: 22, p: 2, h: 4, png: true, voice: 0.9, cast: 0.45,
    ult: 'Абсолют', cd: 20, sound: 'akashi', about: 'Ставит босса на колени на 3 секунды и не даёт двигаться 5. Готово каждые 20 секунд.' },
  oldgod: { name: 'Старый бог', role: 'Старше самой зимы', rare: 'epic', s: 20, p: 2, h: 5, png: true, voice: 0.5, cast: 0.45, lasts: 5,
    form: 'eyes', ult: 'Старый бог здесь', cd: 18, sound: 'oldgod',
    about: 'Глаза загораются, и из них бьют лазеры: 5 секунд жгут всё, на что смотришь.' },
  fur: { name: 'Игорь Синяк', role: 'Холод к лицу', rare: 'myth', s: 22, p: 2, h: 4, png: true, voice: 1.2,
    ult: 'Минус сорок', about: 'Замораживает всех на экране и стягивает подарки.' },
  punk: { name: 'меллстрой', role: 'Красный и громкий', rare: 'legend', s: 23, p: 3, h: 4, png: true, voice: 0.7,
    ult: 'Пять ракет', about: 'Залп из пяти ракет по прицелу.' },
  arima: { name: 'Арима Кишо', role: 'Белый и безупречный', rare: 'legend', s: 24, p: 3, h: 5, png: true, voice: 0.66, cast: 0.5, lasts: 12,
    aura: '#6fb6ff', ult: 'Wakata', cd: 30, sound: 'arima',
    about: 'Урон ×10 и скорость ×5 на 12 секунд. Молнии сами бьют тех, кто рядом.' },
  chroma: { name: 'Хромо меллстрой', role: 'Каждую секунду другой', rare: 'chroma', s: 25, p: 3, h: 5, png: true, voice: 0.7,
    ult: 'Радуга', about: 'Урон, скорость и лечение на 8 секунд. Цвет постоянно меняется.' },
  kaneki: { name: 'Канеки Кен', role: 'Глаз гуля ещё спит', rare: 'chroma', s: 25, p: 3, h: 5, png: true, voice: 0.85, cast: 0.5, lasts: 12,
    form: 'ghoul', aura: '#ff3b4a', ult: 'Хруст пальца', cd: 30, sound: 'kaneki',
    about: 'Глаз гуля просыпается: за спиной кагуне, урон ×10 и скорость ×5 на 12 секунд.' },
};
export const HERO_IDS = Object.keys(HEROES);
/** Heroes of the first versions that are gone: who took their place, or how many gifts are given back for them. */
export const GONE = { madk1d: ['hoodie', 480], macan: ['vest', 840], capybara: [null, 480], floppa: [null, 1500], zaya: [null, 270] };
/** The folder with the pictures of a hero. */
export const skin = (id, ny, form = '') => `${id}${form && `_${form}`}${ny && HEROES[id].png ? '_ny' : ''}`;
/** Where the eyes of the Old God are on every frame: x and y of both, in art pixels from the middle and from the ground. */
export const EYES = { idle: [-5.6, -50.2, 4.2, -50.6], idle_2: [-5.9, -49.3, 4.3, -49.7], run_1: [-2.9, -51.7, 7.3, -51.4],
  run_2: [-2.9, -52.5, 7.3, -52.5], run_3: [-2.9, -51.6, 7.2, -51.4], run_4: [-2.9, -52.5, 7.3, -52.5], jump: [-5.8, -56.8, 4.4, -57.9],
  crouch: [-5.8, -41.3, 4.3, -41.6] };

/** What a hero says in common situations: the story is one, the voices are thirteen. */
export const VOICE = {
  teacher: { wake: 'Подъём. Компиляция дня началась.', snow: 'Снег: бесплатный, без лицензии.', yes: 'Принято, коммичу.',
    no: 'Не сейчас, у меня дедлайн.', boss: 'Сейчас проверим твоё домашнее задание.', low: 'Ещё чуть-чуть, и StackOverflow.',
    win: 'Билд зелёный.', neighbor: 'Сосед не проходит код-ревью. Что-то скрывает.', lock: 'Закрыто. Модификатор private.',
    loop: 'Цикл без условия выхода. Классика.' },
  hoodie: { wake: 'Воу, бит дня пошёл!', snow: 'Свежий снег, свежий трек.', yes: 'Погнали-погнали!', no: 'Не в моём темпе.',
    boss: 'Включаю бас, выключаю босса!', low: 'Темп падает, эй!', win: 'Это хит!', neighbor: 'Сосед играет в миноре. Подозрительно.',
    lock: 'Закрыто. Нужен другой заход.', loop: 'День на повторе. Как мой любимый трек.' },
  vest: { wake: 'Доброе утро, братья.', snow: 'Снег честный. Уважаю.', yes: 'Брат, всё будет.', no: 'Не по-братски это.',
    boss: 'Давай по-братски. Но серьёзно.', low: 'Держусь, брат.', win: 'За наших.', neighbor: 'Сосед тоже чей-то брат. Разберёмся.',
    lock: 'Закрыто, брат.', loop: 'День тот же. А братья рядом.' },
  blond: { wake: 'Утро как припев: уже звучало.', snow: 'Снег идёт точно в кадр.', yes: 'По рукам!', no: 'Не в этом куплете.',
    boss: 'Сейчас будет финал тура!', low: 'Дыхание сбилось…', win: 'Зал стоит!',
    neighbor: 'У соседа варежки детские сушатся. А детей нет.', lock: 'Закрыто. Поищу служебный вход.',
    loop: 'Одна и та же песня по кругу. Слова уже знаю.' },
  fur: { wake: 'Я сияю даже в 6:30.', snow: 'Под цвет шубы.', yes: 'Так и быть.', no: 'Не мой уровень.', boss: 'Дорогуша, ты не в форме.',
    low: 'Где мой свет?', win: 'Аплодисменты.', neighbor: 'Красное пальто наизнанку. Стиль скрывает правду.', lock: 'Закрыто? Для меня?',
    loop: 'Каждый день премьера. Один и тот же спектакль.' },
  punk: { wake: 'Утро? Опять?! ЛАДНО!', snow: 'Белый. Скучно. Кидаю!', yes: 'ЗАМЕТАНО!', no: 'НЕ-А!', boss: 'НУ ДАВАЙ, ДУШНИЛА!',
    low: 'Я ещё громкий!', win: 'МЫ НЕ ТАЕМ!', neighbor: 'Тихий слишком. Тихим не верю.', lock: 'ОТКРЫВАЙ! А, никого.',
    loop: 'Система зациклилась. Ломаем!' },
  naruto: { wake: 'Подъём! Сегодня точно получится!', snow: 'Снег! А клона из него слепить можно?', yes: 'Даю слово!',
    no: 'Это не мой путь.',
    boss: 'Я не отступлю. Проверено!', low: 'Рано… сдаваться…', win: 'Получилось! Я же говорю!',
    neighbor: 'Он всё время один. Мне такое знакомо.', lock: 'Закрыто. Зайдём с другой стороны!',
    loop: 'День повторяется? Значит, будет ещё попытка!' },
  kaneki: { wake: 'Тот же потолок. То же утро.', snow: 'Белый. Как волосы.', yes: 'Хорошо.', no: 'Лучше не надо.',
    boss: 'Теперь моя очередь.', low: 'Ещё… держусь…', win: 'Всё. Тихо.', neighbor: 'От соседа пахнет льдом. И одиночеством.',
    lock: 'Заперто. Подожду.', loop: 'Дело не во мне. Дело в этом дне.' },
  arima: { wake: 'Подъём. Без лишних движений.', snow: 'Видимость хорошая.', yes: 'Принято.', no: 'Нецелесообразно.',
    boss: 'Это не займёт много времени.', low: 'Любопытно.', win: 'Закончено.', neighbor: 'Сосед скрывает больше, чем показывает.',
    lock: 'Заперто. Запомним.', loop: 'День повторяется. Ошибки тоже.' },
  akashi: { wake: 'Утро. Как и ожидалось.', snow: 'Снег падает туда, куда нужно.', yes: 'Разумеется.', no: 'Исключено.',
    boss: 'На колени.', low: 'Этого… не было в плане.', win: 'Победа. Как дыхание.',
    neighbor: 'Я вижу его следующий шаг. Он боится.', lock: 'Дверь откроется. Вопрос времени.',
    loop: 'Один и тот же день. Все ходы уже известны.' },
  oldgod: { wake: 'Старый бог проснулся.', snow: 'Снег меня помнит.', yes: 'Да будет так.', no: 'Не угодно.', boss: 'Старый бог здесь.',
    low: 'Вера слабеет…', win: 'Так было всегда.', neighbor: 'Обида у него старше его самого.', lock: 'Даже боги стучат.',
    loop: 'Вечность? Видали и подлиннее.' },
  ogbuda: { wake: 'Ааахъ… Утро.', snow: 'Холодно, но стильно.', yes: 'Холд он… Ладно, да.', no: 'Холд он, холд он. Нет.',
    boss: 'Холд он! Сейчас будет громко.', low: 'Холд… он…', win: 'Ааахъ! Есть.', neighbor: 'Сосед тихий. Слишком тихий.',
    lock: 'Холд он, тут закрыто.', loop: 'Опять этот день. Холд он.' },
};
VOICE.chroma = { ...VOICE.punk, wake: 'Сегодня я… какой я сегодня?!', win: 'ВСЕ ЦВЕТА ПОБЕДИЛИ!', loop: 'День один, а цветов восемь!' };
