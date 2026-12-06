// Latin keys -> Russian ЙЦУКЕН positions, so a player on an English layout can still type.
// Same table as the originals: acrosstikh app/src/lib/game/engine.js LATIN, destination_unknown norm.js LATIN.
const LATIN = new Map(
  Object.entries({
    "'": "Э",
    ",": "Б",
    ".": "Ю",
    ";": "Ж",
    "[": "Х",
    "]": "Ъ",
    "`": "Е",
    a: "Ф",
    b: "И",
    c: "С",
    d: "В",
    e: "У",
    f: "А",
    g: "П",
    h: "Р",
    i: "Ш",
    j: "О",
    k: "Л",
    l: "Д",
    m: "Ь",
    n: "Т",
    o: "Щ",
    p: "З",
    q: "Й",
    r: "К",
    s: "Ы",
    t: "Е",
    u: "Г",
    v: "М",
    w: "Ц",
    x: "Ч",
    y: "Н",
    z: "Я",
  }),
);

/**
 * Maps Latin-layout keystrokes to Russian letters; other characters pass through.
 *
 * @param text - Typed text.
 * @returns Text with Latin keys replaced by the Russian letters on the same keys.
 */
export function fromLatinKeys(text: string): string {
  let out = "";
  for (const char of text) {
    out += LATIN.get(char.toLowerCase()) ?? char;
  }
  return out;
}
