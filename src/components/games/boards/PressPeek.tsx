import { useEffect, useRef, useState } from "react";
import type { ReactElement, ReactNode } from "react";
import { createPortal } from "react-dom";

const PEEK_MS = 900;
const BUZZ_MS = 15;

/** Where a long press landed and what it left in the cell. */
export interface Peek {
  /** Pointer position on screen, px. */
  x: number;
  y: number;
  /** What the cell holds after the press. */
  mark: ReactNode;
  /** Grows with every press, so the same cell pressed twice shows again. */
  id: number;
}

/** The long-press preview and the function that shows a new one. */
export interface PeekState {
  peek: Peek | null;
  show: (x: number, y: number, mark: ReactNode) => void;
}

/**
 * State of the long-press preview: `show` puts it above the finger and buzzes the phone where it can.
 *
 * @returns The current preview and the function that shows a new one.
 */
export function usePeek(): PeekState {
  const [peek, setPeek] = useState<Peek | null>(null);
  const count = useRef(0);
  useEffect(() => {
    // Hides the preview once it has faded; a new press restarts the wait.
    const timer = setTimeout(() => {
      if (peek !== null) {
        setPeek(null);
      }
    }, PEEK_MS);
    return (): void => {
      clearTimeout(timer);
    };
  }, [peek]);
  const show = (x: number, y: number, mark: ReactNode): void => {
    count.current += 1;
    setPeek({ id: count.current, mark, x, y });
    // Android buzzes; Safari on iPhone has no vibration, the preview alone tells what happened.
    if ("vibrate" in navigator) {
      navigator.vibrate(BUZZ_MS);
    }
  };
  return { peek, show };
}

/**
 * The mark a long press left, shown above the finger for a moment, as a phone keyboard shows the pressed key: under
 * the finger the cell itself cannot be seen (tester feedback, 2026-12-22).
 *
 * @param props - The preview.
 * @param props.peek - The preview, or null.
 * @returns The preview over the page, or nothing.
 */
export function PressPeek(props: { peek: Peek | null }): ReactElement | null {
  const { peek } = props;
  if (peek === null) {
    return null;
  }
  return createPortal(
    <span key={peek.id} className="kr-peek" style={{ left: peek.x, top: peek.y }} aria-hidden="true">
      {peek.mark}
    </span>,
    document.body,
  );
}
