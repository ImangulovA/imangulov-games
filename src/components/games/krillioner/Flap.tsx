import { useEffect, useState } from "react";
import type { ReactElement } from "react";

/** One flip of a flap, ms. */
const FLIP_MS = 55;
/** Fewest flips a changed digit makes, so every digit is seen to turn. */
const MIN_FLIPS = 6;
const DIGITS = 10;
const ZERO = "0".codePointAt(0) ?? 48;

/**
 * Whether a character is a digit the board turns.
 *
 * @param char - One character.
 * @returns True for 0..9.
 */
function isDigit(char: string): boolean {
  return char >= "0" && char <= "9";
}

/**
 * Digits a flap shows on its way from one digit to another, the way a departures board turns: forward only, at
 * least {@link MIN_FLIPS} flips.
 *
 * @param from - Digit shown before, or "" for none.
 * @param to - Digit to stop on.
 * @returns The digits after the first, ending with `to`.
 */
function turns(from: string, to: string): Array<string> {
  const start = isDigit(from) ? Number(from) : 0;
  const end = Number(to);
  let flips = (end - start + DIGITS) % DIGITS;
  while (flips < MIN_FLIPS) {
    flips += DIGITS;
  }
  return Array.from({ length: flips }, (_, index) =>
    String.fromCodePoint(ZERO + ((start + index + 1) % DIGITS)),
  );
}

/**
 * The frames of the board: each digit of the new text turns from the digit standing in its place (counted from the
 * right), one flip a frame, the left digits starting a frame later each.
 *
 * @param from - Text shown before.
 * @param to - Text to stop on.
 * @returns Frames, the last one equal to `to`.
 */
export function flapFrames(from: string, to: string): Array<string> {
  const chars = to.split("");
  const old = from.split("");
  const shift = old.length - chars.length;
  const paths = chars.map((char, index) => {
    const before = old[index + shift] ?? "";
    // A digit that stays the same stands still.
    if (!isDigit(char) || before === char) {
      return [];
    }
    // The rightmost digit starts first, as the board on an airport does row by row.
    const delay = chars.length - 1 - index;
    return [...Array.from({ length: delay }, () => (isDigit(before) ? before : "0")), ...turns(before, char)];
  });
  const length = Math.max(0, ...paths.map((path) => path.length));
  return Array.from({ length }, (_, frame) =>
    chars
      .map((char, index) => {
        const path = paths[index] ?? [];
        return path.length === 0 ? char : (path[Math.min(frame, path.length - 1)] ?? char);
      })
      .join(""),
  );
}

/**
 * Whether the reader asked for less motion.
 *
 * @returns True when the board should stand still.
 */
function stillMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export interface FlapProps {
  /** The sum to stop on. */
  text: string;
  /** The sum standing on the board before; the board starts from zeros when it is left out. */
  from?: string;
}

/**
 * A sum on a split-flap board: its digits turn until they stop on the sum (Amal, 2026-12-21). Screen readers get
 * the sum once.
 *
 * @param props - The sum and where it turns from.
 * @returns The board.
 */
export function Flap(props: FlapProps): ReactElement {
  const { text, from = "" } = props;
  const [shown, setShown] = useState(() => (stillMotion() ? text : (flapFrames(from, text)[0] ?? text)));
  useEffect(() => {
    // Sums are digits, spaces, signs and ₽ or £: one UTF-16 unit each, so split("") is safe.
    const frames = stillMotion() ? [text] : flapFrames(from, text);
    let frame = 0;
    setShown(frames[0] ?? text);
    const timer = window.setInterval(() => {
      frame += 1;
      if (frame >= frames.length) {
        window.clearInterval(timer);
        setShown(text);
        return;
      }
      setShown(frames[frame] ?? text);
    }, FLIP_MS);
    return (): void => {
      window.clearInterval(timer);
    };
  }, [from, text]);
  return (
    <span className="kr-flap">
      <span className="kr-flap__read">{text}</span>
      <span aria-hidden="true">
        {shown.split("").map((char, index) =>
          isDigit(char) ? (
            // The key changes with the digit, so each new digit plays the flip again.
            <span key={`${String(index)}-${char}`} className="kr-flap__cell">
              {char}
            </span>
          ) : (
            <span key={String(index)}>{char}</span>
          ),
        )}
      </span>
    </span>
  );
}
