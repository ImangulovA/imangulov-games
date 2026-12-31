/**
 * What changed on the site, newest first. Feeds the public changelog page (`/devlog`) and the one-time notes: an item
 * about games shows once inside each of its games, an item about the whole site (`games: []`) once on the hub, both
 * only to returning players. Every player-visible change gets an item here (AGENTS.md § News notes).
 */
export interface NewsItem {
  /** Stable id: the key stored once the player has seen the note in a game. Never reuse one. */
  id: string;
  /** Day the change went live, `YYYY-MM-DD`. */
  date: string;
  /** Hub game ids (`src/lib/hub/games.ts`) the change is about; empty for the whole site. */
  games: ReadonlyArray<string>;
  /** One or two short sentences in Russian. */
  text: string;
  /**
   * The same in English, for the English site: given to items about the whole site or about a game with an English
   * interface (`EN_GAMES` in `src/lib/lang.ts`). Items without it are left out of the English changelog and notes.
   */
  en?: string;
  /**
   * Whether an item about games shows once on the hub instead of inside them: for a change that moves a game off the
   * hub, where its players would otherwise miss it. Without `en` it shows on the Russian hub only.
   */
  onHub?: boolean;
  /** A page that tells more, shown after the text: in Russian, and optionally in English for the English site. */
  link?: { ru: NewsLink; en?: NewsLink };
}

/** A link under a news item. */
export interface NewsLink {
  /** Full URL. */
  href: string;
  /** Link text. */
  label: string;
}

import type { Lang } from "@/lib/lang";

/** Items before this day were written for the changelog after the fact and never show as notes. */
export const NOTES_SINCE = "2026-12-14";

export const NEWS: ReadonlyArray<NewsItem> = [
  {
    date: "2026-12-31",
    games: [],
    id: "share-picture-rank-steps",
    text: "Картинка с результатом: длинное название игры больше не налезает на кубок, корону и отметку места (спасибо Андрею Г. за найденный баг). Место на картинке и на экране конца игры теперь показано ступенями: топ-3, топ-10%, топ-25% или топ-50%, а всем остальным «Отличная работа!» (идея Егора К.).",
    en: "Result picture: a long game name no longer runs into the cup, the crown or the place mark (thanks to Andrey G. for spotting the bug). The place on the picture and on the end screen now goes in steps: top 3, top 10%, top 25% or top 50%, and \"Great job!\" for everyone else (idea by Egor K.).",
  },
  {
    date: "2026-12-31",
    games: ["krugozor"],
    id: "krugozor-thanks-mari-landmarks",
    text: "Спасибо Мари за помощь в калибровке зачёта задания «Достопримечательности» и последующих за ним.",
  },
  {
    date: "2026-12-31",
    games: [],
    id: "logic-difficulty-mix",
    text: "С 1 января логические паззлы не бывают все сложными в один день: из пяти (Akari, Troix, Нурикаби, Звёздная битва, Какуро) каждый день один сложный, один лёгкий, остальные средние. Средние Какуро и Troix стали легче, бывшие средние теперь считаются сложными, а самые большие поля Какуро ушли совсем. Звёздная битва больше не бывает сложной.",
    en: "From 1 January the logic puzzles are no longer all hard on the same day: of the five (Akari, Troix, Nurikabe, Star Battle, Kakuro), each day one is hard, one is easy and the rest are medium. Medium Kakuro and Troix are now lighter, the old medium boards count as hard, and the biggest Kakuro boards are gone. Star Battle is never hard any more.",
  },
  {
    date: "2026-12-31",
    games: ["krillioner-it"],
    id: "krillioner-it-one-letter",
    text: "Однобуквенные ответы из списка, например языки C и R, теперь засчитываются; раньше игра называла их слишком короткими.",
    en: "One-letter answers from the list, such as the languages C and R, now count; before, the game called them too short.",
  },
  {
    date: "2026-12-31",
    games: [],
    id: "krillioner-it-launch",
    text: "Новая игра: «Кто хочет стать криллионером? IT Edition». Каждый день 7 вопросов про IT, ИИ и данные; чем реже ваш верный ответ, тем больше денег. Ответы по-русски и по-английски засчитываются одинаково.",
    en: "New game: Who Wants to Be a Krillioner? IT Edition. Every day, 7 questions on IT, AI and data; the rarer your valid answer, the more money it pays. Answers in English or Russian count the same.",
  },
  {
    date: "2026-12-30",
    games: [],
    id: "dark-theme",
    text: "На сайте появилась тёмная тема. По умолчанию она включается вместе с тёмной темой устройства; кнопка рядом с переключателем языка выбирает светлую, тёмную или как на устройстве.",
    en: "The site now has a dark theme. By default it follows your device; the button next to the language switch picks light, dark or as on your device.",
  },
  {
    date: "2026-12-29",
    games: ["krillioner"],
    id: "krillioner-kind-judge",
    link: {
      en: {
        href: "https://imangulov.uk/research/krillioner-scoring-en.html",
        label: "How Krillioner priced rarity and what we changed, with all the maths",
      },
      ru: {
        href: "https://imangulov.uk/research/krillioner-scoring.html",
        label: "Как Криллионер считал редкость и что мы поменяли: статья со всей математикой",
      },
    },
    text: "Спасибо всем, кто писал про судью криллионера! С 29 декабря новый верный ответ, которого нет в нашем списке, приносит миллион; полмиллиона, только если судья сочтёт его общеизвестным. Судья больше не подсказывает правильные ответы в пояснениях, на карточке видно, откуда сумма, а после игры можно посмотреть, сколько давал каждый ответ из списка. Прошлые результаты не пересчитываем: простите тех, кому раньше недодали за редкий ответ.",
    en: "Thanks to everyone who wrote about the Krillioner judge! From 29 December a new valid answer that is not on our list wins the million; half a million only if the judge finds it widely known. The judge no longer hints at right answers in its explanations, the card shows where the sum comes from, and after the game you can see what each answer on our list paid. Past results stay as they were: sorry to those who got less than they deserved for a rare answer.",
  },
  {
    date: "2026-12-28",
    games: ["akari", "kakuro", "nurikabe", "star-battle", "troix"],
    id: "board-hints",
    text: "В логических паззлах появились подсказки. «Проверить» обводит клетки с ошибками и добавляет 1 минуту к времени, «Открыть клетку» показывает ответ в выбранной клетке и добавляет 3 минуты. Таблица дня считает итог: время плюс подсказки.",
    en: "The logic puzzles now have hints. «Check» outlines the wrong cells and adds 1 minute to your time; «Open a cell» shows the answer in the cell you pick and adds 3 minutes. The daily leaderboard ranks by the total: time plus hints.",
  },
  {
    date: "2026-12-26",
    games: ["kotoryb"],
    id: "kotoryb-retired",
    onHub: true,
    text: "Я решил перестать поддерживать Которыб: у меня нет ресурсов вести эту игру на должном уровне, а её текущее состояние меня не устраивает. Игра переехала с главной в архив (ссылка внизу страницы). Там остаются все прошлые выпуски и те, что алгоритм уже подготовил, по одному в день до 28 марта 2027 года, но их я больше не проверяю.",
  },
  {
    date: "2026-12-23",
    games: ["krillioner"],
    id: "krillioner-golden-million-thanks",
    text: "Спасибо Дарьяне Д. сотоварищи, что мы успели поправить некоторые глупые ошибки в сегодняшнем криллионере! Теперь золотой ответ всегда приносит миллион.",
    en: "Thanks to Daryana D. and friends: thanks to them we fixed some silly mistakes in today's Krillioner in time! The golden answer now always wins the million.",
  },
  {
    date: "2026-12-22",
    games: ["star-battle", "akari"],
    id: "long-press-peek",
    text: "Долгое нажатие на телефоне теперь видно: над пальцем на секунду появляется клетка с тем, что поставилось.",
    en: "A long press on a phone now shows what it did: the cell pops up above your finger for a second.",
  },
  {
    date: "2026-12-22",
    games: [],
    id: "hub-logic-lessons-feedback",
    text: "Спасибо Моте Гомону за обстоятельный фидбек на новые логические паззлы! Постарался сделать их интерфейс и обучение лучше! Оставляйте фидбек мне в ЛС или нажимая на кнопку жука на верху страницы!",
    en: "Thanks to Motya Gomon for detailed feedback on the new logic puzzles! I tried to make their interface and tutorials better. Send me feedback in DMs or with the bug button at the top of the page!",
  },
  {
    date: "2026-12-22",
    games: [],
    id: "hub-hearts",
    text: "На карточке каждой игры появилось сердечко: нажмите, чтобы добавить игру в «Мои игры» или убрать её оттуда. Сердечки работают для тех, у кого есть аккаунт.",
    en: "Every game card now has a heart: tap it to add the game to “My games” or take it out. Hearts work for players with an account.",
  },
  {
    date: "2026-12-21",
    games: [],
    id: "hub-krillioner-and-kinds",
    text: "«Кто хочет стать криллионером?» теперь на главной, рядом с остальными играми. У каждой игры появились подписи: логическая, словесная, тривия. Кнопки над играми оставляют на главной только игры одного вида, а в списке «Мои игры» можно разом добавить все игры вида.",
    en: "“Who Wants to Be a Krillioner?” is now on the home page with the other games. Every game is now marked as logic, word or trivia. The buttons above the games show only one kind, and in “My games” you can add all games of a kind at once.",
  },
  {
    date: "2026-12-21",
    games: [],
    id: "help-button-opens-lesson",
    text: "Кнопка «?» в шапке каждой игры теперь сразу открывает «Как играть»: короткое обучение на примерах. Правила текстом открываются из обучения, кнопкой «Правила текстом».",
    en: "The “?” button at the top of every game now opens “How to play” straight away: a short tutorial with examples. The written rules open from the tutorial, with the “Rules as text” button.",
  },
  {
    date: "2026-12-20",
    games: ["akari", "nurikabe", "kakuro", "star-battle", "troix"],
    id: "logic-puzzles-tables",
    text: "У новых головоломок заработала таблица дня: после решения видно ваше место среди всех, кто решил это поле, по времени.",
    en: "The new puzzles now have a daily leaderboard: once you solve the board, you see your place among everyone who solved it, by time.",
  },
  {
    date: "2026-12-20",
    games: [],
    id: "logic-puzzles-launch",
    text: "Пять новых ежедневных головоломок: Akari, Нурикаби, Какуро, Звёздная битва и Troix. Каждый день новое поле в каждой, первая неделя лёгкая, дальше лёгкие, средние и сложные по очереди. Перед первой задачей короткое обучение на маленьких полях.",
    en: "Five new daily puzzles: Akari, Nurikabe, Kakuro, Star Battle and Troix. A new board in each every day; the first week is easy, then easy, medium and hard take turns. A short tutorial on small boards comes before the first puzzle.",
  },
  {
    date: "2026-12-19",
    games: [],
    id: "settings-my-games",
    text: "Список «Мои игры» теперь можно поправить и в настройках аккаунта: меню аккаунта, «Настройки», раздел «Мои игры». Там тот же чеклист, что под играми на главной.",
    en: "You can now edit “My games” in your account settings too: account menu, “Settings”, the “My games” section. It is the same checklist as under the games on the home page.",
  },
  {
    date: "2026-12-19",
    games: [],
    id: "site-english-devlog",
    text: "У английской версии сайта появилась своя страница «Что нового» и свои заметки об изменениях: в них только то, что касается английских игр и всего сайта.",
    en: "The English site now has its own “What's new” page: changes to the whole site and to the English games, day by day. You'll find the link at the bottom of the home page.",
  },
  {
    date: "2026-12-18",
    games: [],
    id: "hub-my-games",
    text: "Если вы играете не во все игры: вверху главной, рядом с кнопкой EN, появилась кнопка «Оставить только мои игры». Она оставляет игры, в которые вы заходили хотя бы три дня, и новые игры, а остальные откроет кнопка «Показать больше игр» внизу. Добавить игры в этот список или убрать из него можно простым чеклистом: «Изменить список» под играми.",
    en: "If you don't play every game: at the top of the home page, next to the language switch, there is now a “Keep only my games” button. It keeps the games you have played on at least three days, plus new games; “Show more games” at the bottom opens the rest. To add games to this list or take them off, tick them under “Edit the list” below the games.",
  },
  {
    date: "2026-12-17",
    games: [],
    id: "site-english-version",
    text: "У сайта появилась английская версия с тремя играми: Train Tracks, Battleships и Anagram Daily. Язык переключается кнопкой EN / RU вверху страницы, рядом с кнопкой «Сообщить об ошибке».",
    en: "The site now has an English version with three games: Train Tracks, Battleships and Anagram Daily. Switch the language with the EN / RU button at the top of the page, next to the “Report a bug” button.",
  },
  {
    date: "2026-12-16",
    games: ["krugozor"],
    id: "krugozor-share-titles",
    text: "На картинке с результатом теперь видны названия викторин, а под ними итог: сколько сердец осталось из 12.",
  },
  {
    date: "2026-12-16",
    games: ["krugozor"],
    id: "krugozor-chem-formula-fix",
    text: "Спасибо Ярославу А. за то, что сообщил об ошибке в задании с химическими формулами, исправили.",
  },
  {
    date: "2026-12-15",
    games: ["anagramma"],
    id: "anagramma-accept-anagrams",
    text: "Поймали баг: если из тех же букв складывалось другое настоящее слово, его не засчитывали, хотя должны были. Починили: теперь засчитывается любое слово из всех букв ответа, и в архиве тоже, больше это не повторится. Извините, если вам досталось лишнее «Неверно».",
  },
  {
    date: "2026-12-14",
    games: [],
    id: "day-nav-archive",
    text: "Кнопки в конце игры теперь стоят парами: вчера и завтра в первом ряду, а во втором архив этой игры и другие игры дня.",
    en: "The buttons at the end of a game now come in pairs: yesterday and tomorrow in the first row, this game's archive and the other games of the day in the second.",
  },
  {
    date: "2026-12-14",
    games: [],
    id: "day-nav-buttons",
    text: "В конце каждой игры появились кнопки на вчерашний и завтрашний день той же игры: завтрашний, когда он откроется. Так удобнее проходить пропущенные дни подряд.",
    en: "At the end of every game there are now buttons for yesterday's and tomorrow's puzzle of the same game (tomorrow's once it opens). Handy for catching up on missed days in a row.",
  },
  {
    date: "2026-12-14",
    games: ["krugozor"],
    id: "krugozor-picture-pairs",
    text: "Новый тип викторин: сопоставление иллюстраций и ответов. Картинку соединяете с названием из списка, вводить ничего не нужно. Первые такие с 16 декабря: птицы, силуэты стран, портреты писателей и композиторов.",
  },
  {
    date: "2026-12-14",
    games: ["kuda-letim"],
    id: "kuda-letim-rank-hints-first",
    text: "Теперь в таблице результатов сначала сравниваем подсказки (без подсказок выше всех), а потом перелёты. Места за прошлые дни тоже пересчитались, извините за перестановку.",
  },
  {
    date: "2026-12-14",
    games: ["akrosstih"],
    id: "akrosstih-hints",
    text: "Появились подсказки: можно открыть букву, на которую нажали, или все закрытые буквы слова. Каждая открытая буква добавляет к итогу 60 секунд.",
  },
  {
    date: "2026-12-13",
    games: ["akrosstih"],
    id: "akrosstih-open-while-typing",
    text: "Слово открывается само, как только набрано целиком; Enter жать не нужно.",
  },
  {
    date: "2026-12-13",
    games: ["krugozor"],
    id: "krugozor-dog-breeds",
    text: "В викторине про породы собак засчитываем и разговорные названия: хаски, корги, сосиска.",
  },
  {
    date: "2026-12-10",
    games: [],
    id: "site-account-menu",
    text: "Меню аккаунта: своя статистика, друзья и настройки. Можно поставить аватар, он виден в таблицах результатов и в профиле.",
    en: "Account menu: your stats, friends and settings. You can set an avatar; it shows in leaderboards and on your profile.",
  },
  {
    date: "2026-12-10",
    games: ["akrosstih"],
    id: "akrosstih-clue-order",
    text: "На экране финиша видно, с какого вопроса игроки чаще всего начинают и какой оставляют на конец.",
  },
  {
    date: "2026-12-10",
    games: ["krugozor"],
    id: "krugozor-cat-breeds",
    text: "В викторине про породы кошек засчитываем и разговорные названия: перс, британец, шотландец.",
  },
  {
    date: "2026-12-10",
    games: [],
    id: "site-analytics-switch",
    text: "Внизу главной страницы появился переключатель «Не собирать статистику».",
    en: "At the bottom of the home page there is now a “Do not collect usage statistics” switch.",
  },
  {
    date: "2026-12-09",
    games: [],
    id: "site-result-pictures",
    text: "У каждой игры есть картинка с результатом без спойлеров: счёт, время и рисунок дня, но не ответы. Её можно отправить, скачать или скопировать.",
    en: "Every game has a result picture without spoilers: score, time and the day's pattern, but no answers. You can share, download or copy it.",
  },
  {
    date: "2026-12-09",
    games: [],
    id: "site-profiles-friends",
    text: "Профили игроков и страница друзей: можно добавить друга и сравнить с ним статистику.",
    en: "Player profiles and a friends page: add a friend and compare your stats.",
  },
  {
    date: "2026-12-09",
    games: ["akrosstih"],
    id: "akrosstih-short-words",
    text: "Слова из одной буквы и каждое слово ответа из нескольких слов открываются прямо при наборе.",
  },
  {
    date: "2026-12-09",
    games: ["kotoryb"],
    id: "kotoryb-timer",
    text: "Время в Которыбе считается так же, как в остальных играх.",
  },
  {
    date: "2026-12-08",
    games: [],
    id: "site-leader-cup",
    text: "Пока вы первый в таблице дня, в тексте для отправки стоит кубок, а на финише написано «Пока вы лидируете».",
    en: "While you are first in the day's leaderboard, your share text carries a cup and the finish screen says “You're in the lead so far”.",
  },
  {
    date: "2026-12-08",
    games: ["krugozor"],
    id: "krugozor-ties",
    text: "При равенстве шаров выше тот, у кого осталось больше сердец, потом больше верных ответов, и только потом время. Последняя пара в «Соедините» встаёт сама, а кнопка «Назад» в браузере возвращает к списку викторин.",
  },
  {
    date: "2026-12-08",
    games: ["kuda-letim"],
    id: "kuda-letim-rules-and-taps",
    text: "В правилах написано, что идёт в зачёт: перелёты и подсказки, а километры нет. В города на карте легче попасть пальцем.",
  },
  {
    date: "2026-12-08",
    games: ["akrosstih"],
    id: "akrosstih-cell-numbers",
    text: "Нажатие на клетку цитаты подсвечивает вопрос с этой буквой. У решённого дня сверху виден ключ.",
  },
  {
    date: "2026-12-08",
    games: ["train-tracks", "battleships"],
    id: "boards-taps",
    text: "В Рельсах нажатие на клетку ставит рельс. В Морском бое данные клетки выглядят как подсказки. В тексте для отправки у обеих игр теперь есть время.",
    en: "In Train Tracks, tapping a cell places a track. In Battleships, the given cells look like clues. The share text of both games now includes your time.",
  },
  {
    date: "2026-12-08",
    games: ["kotoryb"],
    id: "kotoryb-categories",
    text: "Видны все категории, Enter переходит к следующей статье.",
  },
];

const SEEN_KEY = "ig-news-seen";

function readSeen(): ReadonlyArray<string> {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(SEEN_KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
}

/** Where a note shows: a hub game id, or null for the hub (site-wide items). */
export type NewsScope = string | null;

const inScope = (item: Readonly<NewsItem>, scope: NewsScope): boolean =>
  scope === null
    ? item.games.length === 0 || item.onHub === true
    : item.onHub !== true && item.games.includes(scope);

// One item about two games is seen separately in each; a bare id is the first note's key (kept for its readers).
const seenKey = (item: Readonly<NewsItem>, scope: NewsScope): string =>
  `${scope ?? "site"}:${item.id}`;

/**
 * The items of the changelog in a language: all of them in Russian, only those with English text in English.
 *
 * @param lang - Language of the page.
 * @returns The items, newest first.
 */
export function newsIn(lang: Lang): ReadonlyArray<NewsItem> {
  return lang === "en" ? NEWS.filter((item) => item.en !== undefined) : NEWS;
}

/**
 * Text of an item in a language.
 *
 * @param item - The item.
 * @param lang - Language of the page.
 * @returns English text on the English site when there is one, else the Russian text.
 */
export function newsText(item: Readonly<NewsItem>, lang: Lang): string {
  return lang === "en" ? (item.en ?? item.text) : item.text;
}

/**
 * Link of an item in a language.
 *
 * @param item - The item.
 * @param lang - Language of the page.
 * @returns The English link on the English site when there is one, else the Russian link; null for an item without one.
 */
export function newsLink(item: Readonly<NewsItem>, lang: Lang): NewsLink | null {
  if (item.link === undefined) {
    return null;
  }
  return lang === "en" ? (item.link.en ?? item.link.ru) : item.link.ru;
}

/**
 * The newest note of a scope the player has not seen yet.
 *
 * @param scope - Hub game id, or null for the hub.
 * @param lang - Language of the page: English shows only items with English text.
 * @returns The note, or null when there is none or storage is unavailable.
 */
export function unseenNewsOf(scope: NewsScope, lang: Lang = "ru"): NewsItem | null {
  if (typeof window === "undefined") {
    return null;
  }
  const seen = new Set(readSeen());
  return (
    newsIn(lang).find(
      (item) =>
        item.date >= NOTES_SINCE &&
        inScope(item, scope) &&
        !seen.has(seenKey(item, scope)) &&
        !seen.has(item.id),
    ) ?? null
  );
}

/**
 * Remembers that the player has seen every note of a scope, so older unseen ones do not show next time.
 *
 * @param scope - Hub game id, or null for the hub.
 */
export function markNewsSeen(scope: NewsScope): void {
  try {
    const seen = new Set(readSeen());
    for (const item of NEWS) {
      if (inScope(item, scope)) {
        seen.add(seenKey(item, scope));
      }
    }
    window.localStorage.setItem(SEEN_KEY, JSON.stringify([...seen]));
  } catch {
    // Private mode or full storage: the note may show again, which is harmless.
  }
}
