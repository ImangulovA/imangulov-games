import type { Lesson } from "@/lib/tutorial";

const KOTORYB: Lesson = {
  steps: [
    {
      bad: "Подсказка: там стоит Эйфелева башня.",
      good: "По категориям называют статью.",
      prompt: "О какой статье речь?",
      say: "Загадана статья Википедии. Даны её категории.",
      show: ["Столицы Франции", "Города на Сене", "Столицы летних Олимпийских игр"],
      task: { answers: ["Париж"], kind: "type", label: "Название статьи" },
    },
    {
      bad: "Второй попытки нет.",
      good: "Одна попытка на статью. Статью можно пропустить.",
      prompt: "Что будет, если ответить неверно?",
      say: "На каждую статью одна попытка.",
      task: {
        correct: 1,
        kind: "choice",
        options: ["Можно попробовать ещё раз", "Попытка сгорит, ответ откроется"],
      },
    },
    {
      bad: "«Питер» и Санкт-Петербург — один город.",
      good: "«Мой ответ верный» даёт полбалла.",
      prompt: "Вы ответили «Питер», а статья — «Санкт-Петербург». Что нажать?",
      say: "Ответ совпал по смыслу, но не засчитан — для этого есть кнопка.",
      task: {
        correct: 0,
        kind: "choice",
        options: ["Мой ответ верный", "Не это имелось в виду"],
      },
    },
  ],
};

const KRUGOZOR: Lesson = {
  steps: [
    {
      bad: "Такой планеты в списке нет. Пример: планета с кольцами.",
      good: "Верные ответы копят шары.",
      prompt: "Назовите любую планету Солнечной системы",
      say: "Четыре викторины в день.",
      task: {
        answers: ["Меркурий", "Венера", "Земля", "Марс", "Юпитер", "Сатурн", "Уран", "Нептун"],
        kind: "type",
        label: "Планета",
      },
    },
    {
      bad: "Ошибка стоит меньше.",
      good: "Ошибка — минус одно сердце. Повтор той же ошибки сердце не снимает.",
      prompt: "У викторины три сердца. Сколько стоит ошибка?",
      say: "У викторины три сердца.",
      task: { correct: 0, kind: "choice", options: ["Одно сердце", "Все три сразу"] },
    },
    {
      bad: "Для победы нужно меньше.",
      good: "Шесть шаров из двенадцати — день пройден.",
      prompt: "Сколько шаров нужно, чтобы взять день?",
      say: "В каждой викторине три шара, всего двенадцать.",
      task: { correct: 1, kind: "choice", options: ["Все 12", "6 из 12"] },
    },
    {
      bad: "Время учитывается последним: сначала шары, потом сердца, потом верные ответы.",
      good: "При равных шарах выше тот, у кого больше сердец, затем больше верных ответов. Время последним.",
      prompt: "У двух игроков по 8 шаров. Кто выше в таблице итогов?",
      say: "Главное в таблице итогов: шары.",
      task: {
        correct: 0,
        kind: "choice",
        options: ["У кого осталось больше сердец", "Кто решил быстрее"],
      },
    },
  ],
};

const KUDA_LETIM: Lesson = {
  steps: [
    {
      bad: "",
      good: "",
      prompt: "Вылет из Москвы. Куда?",
      say: "Загадан город. После каждого перелёта — подсказка.",
      task: {
        correct: null,
        kind: "choice",
        options: ["Лондон", "Каир", "Токио"],
        replies: [
          "Лондон. Первая буква совпала: «Л».",
          "Каир. Буквы не совпали. Загаданный город западнее.",
          "Токио. Буквы не совпали. Загаданный город восточнее.",
        ],
      },
    },
    {
      bad: "Не этот город. Подсказки: на «Л», четыре буквы, Южная Америка.",
      good: "Город найден. В игре 15 перелётов; чем их меньше, тем выше место. Километры не в счёт.",
      prompt: "Город на «Л», четыре буквы, Южная Америка. Куда теперь?",
      say: "Подсказки складываются.",
      task: { correct: 0, kind: "choice", options: ["Лима", "Лион", "Лагос"] },
    },
  ],
};

const AKROSSTIH: Lesson = {
  steps: [
    {
      bad: "Подсказка: светит по ночам и вызывает приливы.",
      good: "Буквы ответа встают на свои номера в сетке.",
      prompt: "Спутник Земли, четыре буквы",
      say: "Сетку открывают ответы на подсказки.",
      task: { answers: ["Луна"], kind: "type", label: "Ответ" },
    },
    {
      bad: "Что делает Луна ночью? Одна буква пропущена.",
      good: "Слово из текста открывает свои буквы в сетке и в ответах подсказок.",
      prompt: "В сетке открыто: «Луна СВЕТ_Т ночью». Какое слово не дописано?",
      say: "В то же поле можно вводить не только ответы, но и слова из скрытого текста.",
      task: { answers: ["Светит"], kind: "type", label: "Слово из текста" },
    },
    {
      bad: "Ключ: первые буквы ответов по порядку.",
      good: "Ключ тоже вводится в поле ответа. Угаданный ключ открывает первую букву каждого ответа.",
      prompt: "Ответы: Луна, Ель, Сом. Какой получился ключ?",
      say: "Ключ складывается из первых букв ответов.",
      task: { correct: 0, kind: "choice", options: ["ЛЕС", "СОЛЬ", "ЛУЧ"] },
    },
  ],
};

const TRAIN_TRACKS: Lesson = {
  steps: [
    {
      bad: "В верхнем ряду и в правом столбце по три клетки с рельсами.",
      good: "Дорога построена. В игре поле больше, правило то же.",
      prompt: "Проведите дорогу от одной отмеченной клетки к другой, от клетки к соседней",
      say: "Числа показывают, сколько клеток с рельсами в ряду и в столбце.",
      task: {
        cols: 3,
        fixed: [0, 8],
        kind: "cells",
        rails: true,
        rows: 3,
        target: [0, 1, 2, 5, 8],
      },
    },
    {
      bad: "Развилок нет.",
      good: "Одна дорога от входа до выхода, без развилок и пересечений.",
      prompt: "Может ли дорога ветвиться?",
      say: "Дорога одна.",
      task: { correct: 1, kind: "choice", options: ["Да, сколько угодно", "Нет, она одна"] },
    },
  ],
};

const BATTLESHIPS: Lesson = {
  steps: [
    {
      bad: "Корабль целиком в одном ряду: числа справа.",
      good: "Корабль найден. В игре их несколько.",
      prompt: "Найдите корабль из трёх клеток",
      say: "Числа показывают, сколько клеток кораблей в ряду и в столбце.",
      task: { cols: 3, fixed: [], kind: "cells", rows: 3, target: [3, 4, 5] },
    },
    {
      bad: "Корабли не касаются.",
      good: "Вокруг каждого корабля только вода, даже по диагонали.",
      prompt: "Могут ли корабли касаться друг друга?",
      say: "Корабли стоят отдельно.",
      task: { correct: 0, kind: "choice", options: ["Нет, даже углами", "Да, бортами"] },
    },
  ],
};

const ANAGRAMMA: Lesson = {
  steps: [
    {
      bad: "Подсказка: ловит мышей.",
      good: "Первое слово. В игре таких слов два.",
      prompt: "Домашний зверь, который мурлычет (3 буквы)",
      say: "Слово отгадывают по подсказке.",
      task: { answers: ["Кот"], kind: "type", label: "Слово" },
    },
    {
      bad: "Подсказка: слово начинается на «Т».",
      good: "Два слова по подсказкам, из их букв — третье.",
      prompt: "Соберите из этих букв то, что бежит по проводам",
      say: "Из тех же букв собирают новое слово.",
      task: { answer: "ток", kind: "tiles", letters: ["К", "О", "Т"] },
    },
  ],
};

const ANAGRAM_DAILY: Lesson = {
  steps: [
    {
      bad: "Hint: it chases mice.",
      good: "First word. The real game has two.",
      prompt: "A pet that purrs (3 letters)",
      say: "A word is solved from its clue.",
      task: { answers: ["Cat"], kind: "type", label: "Word" },
    },
    {
      bad: "Hint: it starts with A.",
      good: "Two clue words, then a third from their letters.",
      prompt: "Rearrange these letters into what a performer does on stage",
      say: "A new word is built from the same letters.",
      task: { answer: "act", kind: "tiles", letters: ["C", "A", "T"] },
    },
  ],
};

/** Akari, after the sandbox tutorial (`logic-puzzles/akari/index.html`): tap the framed cells in order. */
const AKARI: Lesson = {
  steps: [
    {
      bad: "Сейчас нужна клетка в рамке.",
      good: "Приём: если число равно количеству свободных соседей, лампочки идут во все. Когда число набрано (или это ноль), игра сама ставит точки в остальных соседей.",
      prompt: "Ноль и угловая двойка",
      say: "Число в чёрной клетке показывает, сколько лампочек стоит в соседних клетках: сверху, снизу, слева и справа. Диагонали не считаются. Рядом с нулём лампочек нет, поэтому его соседей игра сразу закрыла точками.",
      task: {
        grid: ["0..", "...", "..2"],
        hint: { bulb: "Нажмите на клетку в рамке: здесь будет лампочка.", dot: "Нажмите на клетку в рамке: здесь будет точка." },
        kind: "akari",
        moves: [
          { col: 2, mark: "bulb", row: 1, why: "У двойки в углу только две соседние белые клетки, а нужно две лампочки. Значит лампочка в обеих." },
          { col: 1, mark: "bulb", row: 2, why: "Вторая соседняя клетка двойки: тоже лампочка. Все клетки освещены." },
        ],
      },
    },
    {
      bad: "Сейчас нужна клетка в рамке.",
      good: "Приём: найдите тёмную клетку и посчитайте, откуда её можно осветить. Остался один вариант: ставьте лампочку.",
      prompt: "Клетка, которую может осветить только одна лампочка",
      say: "Каждая белая клетка должна быть освещена. Иногда осветить клетку может лишь один вариант. Тогда лампочка стоит именно там.",
      task: {
        grid: ["2..", "...", "..."],
        hint: { bulb: "Нажмите на клетку в рамке: здесь будет лампочка.", dot: "Нажмите на клетку в рамке: здесь будет точка." },
        kind: "akari",
        moves: [
          { col: 1, mark: "bulb", row: 0, why: "Угловая двойка: обе соседние клетки получают лампочки." },
          { col: 0, mark: "bulb", row: 1, why: "Вторая соседняя клетка двойки: лампочка." },
          { col: 2, mark: "bulb", row: 2, why: "Правый нижний угол пока тёмный. Его строку и колонку уже закрывают соседние клетки, все они освещены и лампочек там быть не может. Осветить угол может только он сам: ставим лампочку." },
        ],
      },
    },
    {
      bad: "Сейчас нужна клетка в рамке.",
      good: "Приём: клетки по диагонали от тройки отмечаем точками сразу, как только увидели тройку.",
      prompt: "Тройка и её диагонали",
      say: "Тройке нужны три лампочки из четырёх соседей. Лампочка в клетке по диагонали от тройки осветила бы сразу двух её соседей (они в одной строке или колонке с этой клеткой), и до трёх не добрать. Поэтому диагонали тройки всегда пустые.",
      task: {
        grid: ["....", ".3..", "....", "1..."],
        hint: { bulb: "Нажмите на клетку в рамке: здесь будет лампочка.", dot: "Нажмите на клетку в рамке: здесь будет точка." },
        kind: "akari",
        moves: [
          { col: 0, mark: "dot", row: 0, why: "Диагональ тройки: точка." },
          { col: 2, mark: "dot", row: 0, why: "Диагональ тройки: точка." },
          { col: 0, mark: "dot", row: 2, why: "Диагональ тройки: точка." },
          { col: 2, mark: "dot", row: 2, why: "Диагональ тройки: точка." },
          { col: 1, mark: "bulb", row: 3, why: "У единицы внизу слева два соседа. Верхний уже с точкой, значит лампочка справа от неё." },
          { col: 1, mark: "bulb", row: 0, why: "Клетку под тройкой освещает нижняя лампочка, поэтому там нет места ещё одной. Остальные три соседа тройки получают лампочки. Первая: сверху." },
          { col: 0, mark: "bulb", row: 1, why: "Вторая лампочка тройки: слева." },
          { col: 2, mark: "bulb", row: 1, why: "Третья лампочка тройки: справа." },
          { col: 3, mark: "bulb", row: 2, why: "Остался один тёмный участок: клетка в правой колонке. Осветить её может только она сама." },
        ],
      },
    },
    {
      bad: "Сейчас нужна клетка в рамке.",
      good: "Приём: если у двух чисел есть общие соседние клетки, считаем их вместе. Лампочек в общих клетках не больше, чем разрешает меньшее число.",
      prompt: "Единица по диагонали от двойки",
      say: "Двойка в центре и единица по диагонали от неё делят две соседние клетки. В этих двух клетках может быть не больше одной лампочки (единица разрешает одну). Значит остальные лампочки двойки стоят вне этой пары.",
      task: {
        grid: ["....", ".1..", "..2.", "..1."],
        hint: { bulb: "Нажмите на клетку в рамке: здесь будет лампочка.", dot: "Нажмите на клетку в рамке: здесь будет точка." },
        kind: "akari",
        moves: [
          { col: 3, mark: "bulb", row: 2, why: "У двойки три свободных соседа. Два из них общие с единицей, и там не больше одной лампочки. Значит третий сосед двойки (справа) получает лампочку." },
          { col: 1, mark: "bulb", row: 3, why: "У нижней единицы осталось два соседа. Правый освещён лампочкой сверху, там лампочки быть не может. Значит лампочка слева." },
          { col: 2, mark: "bulb", row: 1, why: "Нижняя лампочка освещает клетку слева от двойки. У двойки остаётся один вариант для второй лампочки: сверху." },
          { col: 0, mark: "bulb", row: 0, why: "Верхний левый угол ещё тёмный, и осветить его может только он сам." },
        ],
      },
    },
    {
      bad: "Сейчас нужна клетка в рамке.",
      good: "Приём: пробная лампочка. Нашли противоречие: ставьте точку. Не нашли: ничего не меняйте, берите другую клетку.",
      prompt: "Пробная лампочка",
      say: "Когда прямых ходов нет, возьмите свободную клетку и представьте в ней лампочку. Если из неё сразу следует противоречие (какая-то клетка остаётся без света или число перебирается), здесь точка.",
      task: {
        grid: ["....", "...0", "..1.", "...."],
        hint: { bulb: "Нажмите на клетку в рамке: здесь будет лампочка.", dot: "Нажмите на клетку в рамке: здесь будет точка." },
        kind: "akari",
        moves: [
          { col: 3, mark: "bulb", row: 3, why: "Клетку под нулём может осветить только нижний угол: слева чёрная единица. Ставим лампочку." },
          { col: 1, mark: "bulb", row: 2, why: "Нижняя лампочка освещает клетку под единицей, значит единица берёт клетку слева." },
          { col: 0, mark: "dot", row: 0, why: "Пробуем лампочку в верхнем левом углу: она осветит верхнюю строку и левую колонку, и клетку слева от нуля не осветит никто. Противоречие, значит здесь точка." },
          { col: 2, mark: "bulb", row: 0, why: "Теперь клетку слева от нуля можно осветить только сверху: лампочка." },
          { col: 0, mark: "bulb", row: 1, why: "Последняя тёмная клетка: левая колонка. Лампочка." },
        ],
      },
    },
  ],
};

const LESSONS = new Map<string, Lesson>(
  Object.entries({
    akari: AKARI,
    akrosstih: AKROSSTIH,
    anagramma: ANAGRAMMA,
    "anagram-daily": ANAGRAM_DAILY,
    battleships: BATTLESHIPS,
    kotoryb: KOTORYB,
    krugozor: KRUGOZOR,
    "kuda-letim": KUDA_LETIM,
    "train-tracks": TRAIN_TRACKS,
  }),
);

const TRAIN_TRACKS_EN: Lesson = {
  steps: [
    {
      bad: "The top row and the right column each have three track pieces.",
      good: "The line is built. The real board is bigger, the rule is the same.",
      prompt: "Draw the line from one marked cell to the other, from cell to neighbouring cell",
      say: "The numbers count the track pieces in each row and column.",
      task: {
        cols: 3,
        fixed: [0, 8],
        kind: "cells",
        rails: true,
        rows: 3,
        target: [0, 1, 2, 5, 8],
      },
    },
    {
      bad: "No forks.",
      good: "One line from entrance to exit, with no forks or crossings.",
      prompt: "Can the line fork?",
      say: "There is one line.",
      task: { correct: 1, kind: "choice", options: ["Yes, as much as it likes", "No, it is one line"] },
    },
  ],
};

const BATTLESHIPS_EN: Lesson = {
  steps: [
    {
      bad: "The whole ship is in one row: see the numbers on the right.",
      good: "Ship found. The real game has several.",
      prompt: "Find the ship of three cells",
      say: "The numbers count the ship cells in each row and column.",
      task: { cols: 3, fixed: [], kind: "cells", rows: 3, target: [3, 4, 5] },
    },
    {
      bad: "Ships do not touch.",
      good: "Every ship is surrounded by water, diagonally too.",
      prompt: "Can ships touch each other?",
      say: "Ships stand apart.",
      task: { correct: 0, kind: "choice", options: ["No, not even at the corners", "Yes, side by side"] },
    },
  ],
};

/** Akari, English, after the same sandbox tutorial. */
const AKARI_EN: Lesson = {
  steps: [
    {
      bad: "Click the framed cell.",
      good: "Trick: if the number equals the count of free neighbors, put bulbs in all of them. When a number is reached (or it is a zero), the game puts dots in the other neighbors by itself.",
      prompt: "Zero and the corner 2",
      say: "The number in a black cell shows how many bulbs stand in the cells next to it: above, below, left and right. Diagonals do not count. A zero has no bulbs next to it, so the game has already marked its neighbors with dots.",
      task: {
        grid: ["0..", "...", "..2"],
        hint: { bulb: "Click the framed cell: a bulb goes here.", dot: "Click the framed cell: a dot goes here." },
        kind: "akari",
        moves: [
          { col: 2, mark: "bulb", row: 1, why: "A corner 2 has only two white neighbors, and it needs two bulbs. So both get a bulb." },
          { col: 1, mark: "bulb", row: 2, why: "The second neighbor of the 2: a bulb too. Every cell is lit." },
        ],
      },
    },
    {
      bad: "Click the framed cell.",
      good: "Trick: find a dark cell and count where it can be lit from. Only one option left: place a bulb.",
      prompt: "A cell that only one bulb can light",
      say: "Every white cell must be lit. Sometimes only one option can light a cell. Then the bulb goes exactly there.",
      task: {
        grid: ["2..", "...", "..."],
        hint: { bulb: "Click the framed cell: a bulb goes here.", dot: "Click the framed cell: a dot goes here." },
        kind: "akari",
        moves: [
          { col: 1, mark: "bulb", row: 0, why: "Corner 2: both neighbors get bulbs." },
          { col: 0, mark: "bulb", row: 1, why: "The second neighbor of the 2: a bulb." },
          { col: 2, mark: "bulb", row: 2, why: "The bottom right corner is still dark. Its row and column are already covered by cells that are lit and cannot hold a bulb. Only the corner itself can light it: place a bulb." },
        ],
      },
    },
    {
      bad: "Click the framed cell.",
      good: "Trick: mark the cells diagonal to a 3 with dots as soon as you see the 3.",
      prompt: "The 3 and its diagonals",
      say: "A 3 needs three bulbs out of four neighbors. A bulb on a diagonal of the 3 would light two of its neighbors at once (they share a row or column with that cell), and you could not reach three. So the diagonals of a 3 are always empty.",
      task: {
        grid: ["....", ".3..", "....", "1..."],
        hint: { bulb: "Click the framed cell: a bulb goes here.", dot: "Click the framed cell: a dot goes here." },
        kind: "akari",
        moves: [
          { col: 0, mark: "dot", row: 0, why: "Diagonal of the 3: a dot." },
          { col: 2, mark: "dot", row: 0, why: "Diagonal of the 3: a dot." },
          { col: 0, mark: "dot", row: 2, why: "Diagonal of the 3: a dot." },
          { col: 2, mark: "dot", row: 2, why: "Diagonal of the 3: a dot." },
          { col: 1, mark: "bulb", row: 3, why: "The 1 at the bottom left has two neighbors. The upper one already has a dot, so the bulb goes in the cell to its right." },
          { col: 1, mark: "bulb", row: 0, why: "The bottom bulb lights the cell under the 3, so there is no room for another bulb there. The other three neighbors of the 3 get bulbs. First: above." },
          { col: 0, mark: "bulb", row: 1, why: "Second bulb of the 3: left." },
          { col: 2, mark: "bulb", row: 1, why: "Third bulb of the 3: right." },
          { col: 3, mark: "bulb", row: 2, why: "One dark area is left: a cell in the right column. Only that cell itself can light it." },
        ],
      },
    },
    {
      bad: "Click the framed cell.",
      good: "Trick: if two numbers share neighboring cells, count those cells together. The shared cells hold no more bulbs than the smaller number allows.",
      prompt: "A 1 diagonal to a 2",
      say: "The 2 in the middle and the 1 diagonal to it share two neighboring cells. Those two cells can hold at most one bulb (the 1 allows one). So the other bulbs of the 2 go outside this pair.",
      task: {
        grid: ["....", ".1..", "..2.", "..1."],
        hint: { bulb: "Click the framed cell: a bulb goes here.", dot: "Click the framed cell: a dot goes here." },
        kind: "akari",
        moves: [
          { col: 3, mark: "bulb", row: 2, why: "The 2 has three free neighbors. Two of them are shared with the 1, and they hold at most one bulb. So the third neighbor of the 2 (on the right) gets a bulb." },
          { col: 1, mark: "bulb", row: 3, why: "The bottom 1 has two neighbors left. The right one is lit by the bulb above, so it cannot hold a bulb. The bulb goes on the left." },
          { col: 2, mark: "bulb", row: 1, why: "The bottom bulb lights the cell to the left of the 2. The 2 has one option left for its second bulb: above." },
          { col: 0, mark: "bulb", row: 0, why: "The top left corner is still dark, and only that cell itself can light it." },
        ],
      },
    },
    {
      bad: "Click the framed cell.",
      good: "Trick: the trial bulb. Found a contradiction: place a dot. Found none: change nothing and try another cell.",
      prompt: "A trial bulb",
      say: "When there are no direct moves, take an empty cell and imagine a bulb in it. If that leads straight to a contradiction (some cell stays dark or a number is exceeded), this cell gets a dot.",
      task: {
        grid: ["....", "...0", "..1.", "...."],
        hint: { bulb: "Click the framed cell: a bulb goes here.", dot: "Click the framed cell: a dot goes here." },
        kind: "akari",
        moves: [
          { col: 3, mark: "bulb", row: 3, why: "Only the bottom corner can light the cell under the 0: the 1 on the left is a black cell. Place a bulb." },
          { col: 1, mark: "bulb", row: 2, why: "The bottom bulb lights the cell under the 1, so the 1 takes the cell on its left." },
          { col: 0, mark: "dot", row: 0, why: "Try a bulb in the top left corner: it lights the top row and the left column, and nobody lights the cell to the left of the 0. Contradiction, so this cell gets a dot." },
          { col: 2, mark: "bulb", row: 0, why: "Now the cell to the left of the 0 can only be lit from above: a bulb." },
          { col: 0, mark: "bulb", row: 1, why: "The last dark cell: the left column. A bulb." },
        ],
      },
    },
  ],
};

/** Lessons of the English interface (`src/lib/lang.ts`). */
const EN_LESSONS = new Map<string, Lesson>(
  Object.entries({
    akari: AKARI_EN,
    "anagram-daily": ANAGRAM_DAILY,
    battleships: BATTLESHIPS_EN,
    "train-tracks": TRAIN_TRACKS_EN,
  }),
);

/** Ids of the games that have an interactive lesson. */
export const LESSON_GAMES: ReadonlyArray<string> = [...LESSONS.keys()];

/**
 * Finds the interactive «Как играть» of a game.
 *
 * @param game - Game id, as on the hub.
 * @param lang - Language of the game's interface; the English lessons cover the English games.
 * @returns The lesson, or null when the game only has written rules.
 */
export function lessonOf(game: string, lang = "ru"): Lesson | null {
  if (lang === "en") {
    return EN_LESSONS.get(game) ?? null;
  }
  return LESSONS.get(game) ?? null;
}
