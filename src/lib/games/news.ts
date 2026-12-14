/**
 * What changed on the site, newest first. Feeds the public changelog page (`/devlog`); an item with `inGame` is also
 * shown once, inside each of its games, to a returning player. Keep each text readable on its own.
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
  /** Also show the note once inside its games. */
  inGame?: true;
}

export const NEWS: ReadonlyArray<NewsItem> = [
  {
    date: "2026-12-14",
    games: ["kuda-letim"],
    id: "kuda-letim-rank-hints-first",
    inGame: true,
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
  },
  {
    date: "2026-12-09",
    games: [],
    id: "site-result-pictures",
    text: "У каждой игры есть картинка с результатом без спойлеров: счёт, время и рисунок дня, но не ответы. Её можно отправить, скачать или скопировать.",
  },
  {
    date: "2026-12-09",
    games: [],
    id: "site-profiles-friends",
    text: "Профили игроков и страница друзей: можно добавить друга и сравнить с ним статистику.",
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

/**
 * The newest in-game note of a game the player has not seen yet.
 *
 * @param game - Hub game id.
 * @returns The note, or null when there is none or storage is unavailable.
 */
export function unseenNewsOf(game: string): NewsItem | null {
  if (typeof window === "undefined") {
    return null;
  }
  const seen = new Set(readSeen());
  return NEWS.find((item) => item.inGame === true && item.games.includes(game) && !seen.has(item.id)) ?? null;
}

/**
 * Remembers that the player has seen a note, so it does not show again.
 *
 * @param id - The note's id.
 */
export function markNewsSeen(id: string): void {
  try {
    const seen = readSeen();
    if (!seen.includes(id)) {
      window.localStorage.setItem(SEEN_KEY, JSON.stringify([...seen, id]));
    }
  } catch {
    // Private mode or full storage: the note may show again, which is harmless.
  }
}
