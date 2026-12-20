import { useCallback, useEffect, useRef, useState } from "react";
import type { ReactElement } from "react";

import { cssVars } from "@/design-system/reading-room/css-vars";
import { useLang } from "@/hooks/use-lang";
import {
  commonLoss,
  flightMs,
  formatRub,
  HOLD_MS,
  ladderRunMs,
  MILESTONES,
  poseAfter,
  rareMoney,
  SPIN_MS,
  TOP_STEP,
} from "@/lib/games/krillioner";
import type { Mode, Pose } from "@/lib/games/krillioner";
import type { Lang } from "@/lib/lang";

import { Chair, SHRIMP } from "./Chair";
import type { Wheels } from "./Chair";
import { Road } from "./Road";

const NBSP = "\u00A0";
/** Ladder rows, top step first. */
const ROWS: ReadonlyArray<number> = Array.from(
  { length: TOP_STEP },
  (_, index) => TOP_STEP - index,
);

/** An answer just closed in this visit: the chair rides from one place to another. */
export interface Beat {
  /** Tells one answer from the next. */
  id: string;
  /** Step the answer reached, 0..15. */
  step: number;
  /** Where the chair stood before the answer, in stretches. */
  from: number;
  /** Where the answer takes it. */
  to: number;
}

/** What the stage does between answers and during a ride. */
type Phase = "idle" | "ladder" | "spin" | "dash";

/** A ride under way: where the camera heads and how long it takes. */
interface Ride {
  route: number;
  flight: number;
}

export interface StageProps {
  /** Mode whose ladder to show; null hides the ladder. */
  mode: Mode | null;
  /** Where the chair stands when no ride is under way, in stretches. */
  route: number;
  /** Pose of the shrimp when no ride is under way. */
  rest: Pose;
  /** The answer to ride for, or null. */
  beat: Beat | null;
}

/**
 * Money a ladder row shows: the prize in the rare mode, the loss in the common one.
 *
 * @param mode - The mode.
 * @param step - Step 1..15.
 * @param lang - Language of the interface.
 * @returns Text.
 */
function rowMoney(mode: Mode, step: number, lang: Lang): string {
  if (mode === "rare") {
    return formatRub(rareMoney(step), NBSP, lang);
  }
  const loss = commonLoss(step);
  return loss === 0 ? formatRub(0, NBSP, lang) : `-${NBSP}${formatRub(loss, NBSP, lang)}`;
}

/**
 * State of a ladder row.
 *
 * @param step - The row's step.
 * @param lit - Step the highlight has reached.
 * @param stopped - Whether the highlight has stopped.
 * @returns rest, run, passed or current.
 */
function rowState(step: number, lit: number, stopped: boolean): string {
  if (step === lit) {
    return stopped ? "current" : "run";
  }
  return step < lit ? "passed" : "rest";
}

/**
 * What the wheels do in a phase.
 *
 * @param phase - The phase.
 * @returns The wheels.
 */
function wheelsOf(phase: Phase): Wheels {
  if (phase === "spin") {
    return "spin";
  }
  return phase === "dash" ? "roll" : "still";
}

/**
 * The whole screen behind the game: Tanya's road from the host's desk to the palace, the shrimp in the studio chair
 * in the middle, and the ladder of sums on the right. After each answer the highlight runs up the ladder, the shrimp
 * reacts, then the chair flies down the road as far as the money takes it, or spins its wheels in place.
 *
 * @param props - Mode, place, pose and the answer to ride for.
 * @returns The stage.
 */
export function Stage(props: Readonly<StageProps>): ReactElement {
  const { mode, route, rest, beat } = props;
  const { lang } = useLang();
  const [phase, setPhase] = useState<Phase>("idle");
  const [pose, setPose] = useState<Pose | null>(null);
  const [lit, setLit] = useState(0);
  const [stopped, setStopped] = useState(false);
  const [ride, setRide] = useState<Ride | null>(null);
  const [top, setTop] = useState(false);
  const timers = useRef<Array<number>>([]);

  const later = useCallback((ms: number, run: () => void): void => {
    timers.current.push(window.setTimeout(run, ms));
  }, []);
  const clear = useCallback((): void => {
    for (const timer of timers.current) {
      window.clearTimeout(timer);
    }
    timers.current = [];
  }, []);
  useEffect(() => clear, [clear]);

  useEffect(() => {
    if (beat === null) {
      return;
    }
    clear();
    const { step, from, to } = beat;
    const run = ladderRunMs(step);
    const flight = flightMs(to - from, step);
    setRide({ flight: 0, route: from });
    setPose(null);
    setTop(step >= TOP_STEP);
    setLit(0);
    setStopped(false);
    setPhase("ladder");
    for (let row = 1; row <= step; row += 1) {
      later((run / step) * row, () => {
        setLit(row);
      });
    }
    later(run, () => {
      setStopped(true);
      setPose(poseAfter(step));
    });
    if (flight <= 0) {
      later(run + HOLD_MS, () => {
        setPhase("spin");
      });
    } else {
      later(run + HOLD_MS, () => {
        setPhase("dash");
        setPose("hold");
        setRide({ flight, route: to });
      });
    }
    later(run + HOLD_MS + (flight > 0 ? flight : SPIN_MS), () => {
      setPhase("idle");
      setPose(null);
      setRide(null);
    });
  }, [beat, clear, later]);

  const shown = ride?.route ?? route;
  const flight = ride?.flight ?? 0;
  // Pictures load up to the stretch after the target, so the next ones are there when the chair gets going.
  const reach = Math.ceil(Math.max(shown, route)) + 1;
  return (
    <div
      className="kr-krill-stage"
      data-phase={phase}
      data-desk={shown <= 0}
      style={cssVars({ "--kr-ms": `${String(flight)}ms` })}
      aria-hidden="true"
    >
      <Road route={shown} duration={flight} reach={reach} />
      <div className="kr-krill-flash" data-on={phase === "dash" && top} />
      <svg className="kr-krill-chair" viewBox="0 0 400 560" focusable="false">
        <g className="kr-krill-chair__jet" key={`${beat?.id ?? ""}-${phase}`}>
          <path
            className="kr-krill-exhaust"
            d="M100 440 20 425 -40 455 -150 470 -40 485 20 515 100 500Z"
          />
          <Chair pose={pose ?? rest} wheels={wheelsOf(phase)} fast={phase === "dash"} />
        </g>
      </svg>
      {mode === null ? null : (
        <ol className="kr-krill-ladder" data-open={phase !== "idle"}>
          {ROWS.map((row) => {
            const state = rowState(row, lit, stopped);
            return (
              <li
                key={row}
                className="kr-krill-row"
                data-state={state}
                data-mile={MILESTONES.includes(row)}
              >
                {state === "current" ? (
                  <img
                    className="kr-krill-row__mark"
                    src={SHRIMP.think}
                    alt=""
                    width={22}
                    height={21}
                  />
                ) : null}
                {rowMoney(mode, row, lang)}
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
