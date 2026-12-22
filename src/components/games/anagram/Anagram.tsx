import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import type { CSSProperties, ReactElement, ReactNode } from "react";

import { DayNav } from "@/components/games/DayNav";
import { Countdown } from "@/components/games/Countdown";
import { GameShell } from "@/components/games/GameShell";
import type { ShellWords } from "@/components/games/GameShell";
import { LetterBoxes } from "@/components/games/LetterBoxes";
import { ShareButton } from "@/components/games/ShareButton";
import { ShareImage } from "@/components/games/ShareImage";
import { Button } from "@/design-system/reading-room/Button";
import { Confetti } from "@/design-system/reading-room/Confetti";
import { cssVars } from "@/design-system/reading-room/css-vars";
import { cx } from "@/design-system/reading-room/cx";
import { LetterTile } from "@/design-system/reading-room/LetterTile";
import { trackHelp } from "@/lib/analytics";
import { mascotReact } from "@/lib/games/mascot-store";
import { useGameDay } from "@/hooks/use-game-day";
import {
  anagramDaySchema,
  anagramMarks,
  anagramShareText,
  anagramStateSchema,
  checkSource,
  fitAnagramState,
  giveUp,
  MAX_SCORE,
  newAnagramState,
  poolLeft,
  revealClue,
  revealFinalLetter,
  revealSourceLetter,
  revealSourceWord,
  submitFinal,
  typeSource,
} from "@/lib/games/anagram";
import type { AnagramDay, AnagramState, Which } from "@/lib/games/anagram";
import { gameDayQuery } from "@/lib/games/day-data";
import { LIVE_SITE } from "@/lib/hub/games";
import type { HubGame } from "@/lib/hub/games";
import { anagramDailyLegacyResult } from "@/lib/legacy/anagram-daily";
import { anagrammaLegacyResult } from "@/lib/legacy/anagramma";
import { anagramCard } from "@/lib/share-image/anagram";

/** Every string of the game, so the Russian and the English versions share one screen. */
export interface AnagramWords {
  shell: ShellWords;
  rules: ReadonlyArray<string>;
  difficulty: string;
  score: string;
  clue: (which: Which) => string;
  boxLabel: (which: Which | "c", index: number) => string;
  check: string;
  revealLetter: string;
  revealWord: string;
  right: string;
  wrong: string;
  opened: string;
  letters: string;
  lettersEmpty: string;
  tileLabel: (letter: string) => string;
  shuffle: string;
  final: string;
  clueHidden: string;
  submit: string;
  revealClue: string;
  revealFinalLetter: string;
  giveUp: string;
  giveUpConfirm: string;
  solved: string;
  wrongFinal: string;
  incomplete: string;
  gaveUp: string;
  clean: string;
  lost: string;
  help: string;
  words: string;
  share: string;
  copied: string;
  manual: string;
  next: string;
  otherGames: string;
  loadError: string;
  accepts: (letter: string) => boolean;
}

const STARS = 3;
const PERCENT = 100;
const RING_RADIUS = 38;
const TILE_MAX = 18;
const TILE_FIT = 0.9;

/**
 * Places a tile on the ring of letters: evenly around a circle, starting at the top.
 *
 * @param order - Position of the tile in the pool.
 * @param count - Number of tiles in the pool.
 * @returns CSS variables with the tile's place and size.
 */
function ringPlace(order: number, count: number): CSSProperties {
  const angle = (order / count) * 2 * Math.PI;
  const size = Math.min(TILE_MAX, ((2 * Math.PI * RING_RADIUS) / count) * TILE_FIT);
  return cssVars({
    "--kr-ring-size": `${size.toFixed(2)}%`,
    "--kr-ring-x": `${(PERCENT / 2 + RING_RADIUS * Math.sin(angle)).toFixed(2)}%`,
    "--kr-ring-y": `${(PERCENT / 2 - RING_RADIUS * Math.cos(angle)).toFixed(2)}%`,
  });
}

interface SourceCardProps {
  which: Which;
  day: AnagramDay;
  state: AnagramState;
  words: AnagramWords;
  feedback: string;
  onChange: (next: AnagramState, feedback: string) => void;
}

function SourceCard(props: SourceCardProps): ReactElement {
  const { which, day, state, words, feedback, onChange } = props;
  const source = state[which];
  return (
    <section className="kr-card" aria-label={words.clue(which)}>
      <p className="pb-caption pb-muted" aria-hidden="true">
        {words.clue(which)}
      </p>
      <p className="pb-body">{day[which].clue}</p>
      <LetterBoxes
        letters={source.typed}
        locked={source.revealed}
        disabled={state.finished}
        correct={source.checkedOk || source.fullReveal}
        accepts={words.accepts}
        label={(index) => words.boxLabel(which, index)}
        onType={(index, letter) => {
          onChange(typeSource(state, which, index, letter), "");
        }}
      />
      <div className="kr-row">
        <Button
          variant="secondary"
          disabled={source.fullReveal}
          onClick={() => {
            const next = checkSource(state, day, which);
            onChange(next, next[which].checkedOk ? words.right : words.wrong);
          }}
        >
          {words.check}
        </Button>
        <Button
          variant="ghost"
          disabled={source.fullReveal}
          onClick={() => {
            onChange(revealSourceLetter(state, day, which), "");
          }}
        >
          {words.revealLetter}
        </Button>
        <Button
          variant="ghost"
          disabled={source.fullReveal}
          onClick={() => {
            onChange(revealSourceWord(state, day, which), words.opened);
          }}
        >
          {words.revealWord}
        </Button>
      </div>
      {feedback === "" ? null : (
        <p
          className={cx(
            "pb-status pb-status--md",
            feedback === words.wrong ? "pb-status--bad" : "pb-status--ok",
          )}
        >
          <span className="pb-status__dot" aria-hidden="true" />
          {feedback}
        </p>
      )}
    </section>
  );
}

function shuffled(pool: ReadonlyArray<string>): Array<string> {
  const next = [...pool];
  for (let index = next.length - 1; index > 0; index -= 1) {
    const other = Math.floor(Math.random() * (index + 1));
    const kept = next[index] ?? "";
    next[index] = next[other] ?? "";
    next[other] = kept;
  }
  return next;
}

function EndPanel(props: {
  game: HubGame;
  day: AnagramDay;
  dayIndex: number;
  state: AnagramState;
  words: AnagramWords;
  onAnnounce: (text: string) => void;
}): ReactElement {
  const { game, day, dayIndex, state, words, onAnnounce } = props;
  const marks = anagramMarks(state, words.clean, words.lost);
  const shareLang = words.shell.lang === "en" ? "en" : "ru";
  return (
    <>
      <p className={cx("pb-status pb-status--lg", state.won ? "pb-status--ok" : "pb-status--bad")}>
        <span className="pb-status__dot" aria-hidden="true" />
        {state.won ? words.solved : words.gaveUp}
      </p>
      <div className="kr-answer">
        <h2 className="pb-question">
          {state.score.toFixed(1)} / {MAX_SCORE}
        </h2>
        <p className="pb-body">
          {words.help}: {marks}
        </p>
      </div>
      <ShareButton
        text={({ leading, topTenth }) =>
          anagramShareText(
            `${LIVE_SITE}${game.path}`,
            dayIndex,
            state.score,
            marks,
            leading,
            topTenth,
          )
        }
        label={words.share}
        copied={words.copied}
        manual={words.manual}
        onAnnounce={onAnnounce}
      />
      <ShareImage
        card={({ elapsedMs, leading }) =>
          anagramCard({ day, dayIndex, elapsedMs, game, lang: shareLang, leading, state })
        }
        gameColor={game.color}
        lang={shareLang}
        onAnnounce={onAnnounce}
      />
      <section className="kr-answer" aria-labelledby="anagram-words">
        <h3 id="anagram-words" className="pb-caption pb-muted">
          {words.words}
        </h3>
        <ol className="kr-results">
          {[day.a, day.b, day.c].map((word) => (
            <li key={word.word} className="kr-result">
              <strong>{word.word.toUpperCase()}</strong>
              <span className="pb-body pb-muted">{word.clue}</span>
            </li>
          ))}
        </ol>
      </section>
      <Countdown label={words.next} />
      <DayNav game={game} day={dayIndex} lang={words.shell.lang} otherGames={words.otherGames} />
    </>
  );
}

/**
 * The anagram game of the day, in Russian or in English: two clued words, a pool of their letters, a final word.
 *
 * @param props - The game as listed on the hub, and its words.
 * @returns The game page.
 */
export function Anagram(props: {
  game: HubGame;
  words: AnagramWords;
  requestedDay?: number;
}): ReactElement {
  const { game, words } = props;
  const store = useGameDay(game.id, game.anchor, anagramStateSchema, props.requestedDay);
  const query = useQuery({
    ...gameDayQuery(game.path.replaceAll("/", ""), store.day ?? 0, anagramDaySchema),
    enabled: store.day !== null,
  });
  const [feedback, setFeedback] = useState({ a: "", b: "", c: "" });
  const [confirming, setConfirming] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const day = query.data;
  const state =
    day === undefined
      ? null
      : store.state === null
        ? newAnagramState(day)
        : fitAnagramState(store.state, day);

  const commit = (next: AnagramState): void => {
    if (next.finished && day !== undefined) {
      const result =
        game.id === "anagramma"
          ? anagrammaLegacyResult(next, day)
          : anagramDailyLegacyResult(next, day);
      store.save(next, `${String(next.score)}/${String(MAX_SCORE)}`, result);
    } else {
      store.save(next);
    }
  };

  let body: ReactNode = (
    <p className="pb-body" role="status">
      {query.isError ? words.loadError : words.shell.loading}
    </p>
  );
  let footer: ReactNode;

  if (day !== undefined && state !== null && store.day !== null) {
    if (state.finished) {
      body = (
        <EndPanel
          game={game}
          day={day}
          dayIndex={store.day}
          state={state}
          words={words}
          onAnnounce={setAnnouncement}
        />
      );
    } else {
      const submit = (): void => {
        const next = submitFinal(state, day);
        let message = words.incomplete;
        if (next.won) {
          message = words.solved;
        } else if (next !== state) {
          message = words.wrongFinal;
        }
        setFeedback({ ...feedback, c: message });
        setAnnouncement(message);
        if (next !== state) {
          mascotReact(game.id, next.won ? "win" : "bad");
          commit(next);
        }
      };
      const left = poolLeft(state.pool, state.final);
      const source = (which: Which): ReactElement => (
        <SourceCard
          which={which}
          day={day}
          state={state}
          words={words}
          feedback={feedback[which]}
          onChange={(next, message) => {
            setFeedback({ ...feedback, [which]: message });
            setAnnouncement(message);
            commit(next);
          }}
        />
      );
      body = (
        <>
          <p className="pb-body">
            <strong>
              {words.score}: {state.score.toFixed(1)} / {MAX_SCORE}
            </strong>
            <span className="pb-muted">
              {" · "}
              {words.difficulty} {"★".repeat(day.difficulty)}
              {"☆".repeat(Math.max(0, STARS - day.difficulty))}
            </span>
          </p>
          {source("a")}
          {source("b")}
          <section className="kr-card" aria-labelledby="anagram-pool">
            <h2 id="anagram-pool" className="pb-caption pb-muted">
              {words.letters}
            </h2>
            {state.pool.length === 0 ? (
              <p className="pb-body pb-muted">{words.lettersEmpty}</p>
            ) : (
              <div className="kr-ring">
                {left.map((tile) => (
                  <LetterTile
                    // The pool is a list of positions: the same letter can appear twice.
                    key={`${tile.letter}-${String(tile.index)}`}
                    className="kr-ring__tile"
                    style={ringPlace(tile.index, state.pool.length)}
                    letter={tile.letter}
                    label={words.tileLabel(tile.letter)}
                    onClick={() => {
                      const empty = state.final.findIndex(
                        (typed, position) =>
                          typed === "" && !state.revealedFinal.includes(position),
                      );
                      if (empty !== -1) {
                        commit({ ...state, final: state.final.with(empty, tile.letter) });
                      }
                    }}
                  />
                ))}
              </div>
            )}
            <div className="kr-row">
              <Button
                variant="secondary"
                disabled={state.pool.length < 2}
                onClick={() => {
                  commit({ ...state, pool: shuffled(state.pool) });
                }}
              >
                {words.shuffle}
              </Button>
            </div>
          </section>
          <section className="kr-card" aria-labelledby="anagram-final">
            <h2 id="anagram-final" className="pb-caption pb-muted">
              {words.final}
            </h2>
            <p className={cx("pb-body", !state.clueRevealed && "pb-muted")}>
              {state.clueRevealed ? day.c.clue : words.clueHidden}
            </p>
            <LetterBoxes
              letters={state.final}
              locked={state.revealedFinal}
              disabled={false}
              correct={false}
              accepts={words.accepts}
              label={(index) => words.boxLabel("c", index)}
              onType={(index, letter) => {
                setFeedback({ ...feedback, c: "" });
                commit({ ...state, final: state.final.with(index, letter) });
              }}
              onEnter={submit}
            />
            <div className="kr-row">
              <Button
                variant="ghost"
                disabled={state.clueRevealed}
                onClick={() => {
                  trackHelp("hint_used", game.id, store.day, "clue");
                  commit(revealClue(state));
                }}
              >
                {words.revealClue}
              </Button>
              <Button
                variant="ghost"
                onClick={() => {
                  trackHelp("hint_used", game.id, store.day, "letter");
                  commit(revealFinalLetter(state, day));
                }}
              >
                {words.revealFinalLetter}
              </Button>
              <Button
                variant="ghost"
                onClick={() => {
                  if (confirming) {
                    setConfirming(false);
                    trackHelp("answer_revealed", game.id, store.day, "all");
                    commit(giveUp(state));
                  } else {
                    setConfirming(true);
                    setAnnouncement(words.giveUpConfirm);
                  }
                }}
              >
                {confirming ? words.giveUpConfirm : words.giveUp}
              </Button>
            </div>
            {feedback.c === "" ? null : (
              <p className="pb-status pb-status--md pb-status--bad">
                <span className="pb-status__dot" aria-hidden="true" />
                {feedback.c}
              </p>
            )}
          </section>
        </>
      );
      footer = (
        <Button fullWidth onClick={submit}>
          {words.submit}
        </Button>
      );
    }
  }

  return (
    <GameShell
      game={game}
      words={words.shell}
      day={store.day}
      ready={store.ready && day !== undefined}
      rulesSeen={store.rulesSeen}
      onDismissRules={store.dismissRules}
      rules={
        <ol className="kr-rules pb-body">
          {words.rules.map((rule) => (
            <li key={rule}>{rule}</li>
          ))}
        </ol>
      }
      phase={state?.finished === true ? "end" : "play"}
      announcement={announcement}
      footer={footer}
      overlay={state?.won === true ? <Confetti /> : null}
    >
      {body}
    </GameShell>
  );
}
