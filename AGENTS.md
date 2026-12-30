## Linting

The `lint` script runs ESLint, then Oxlint with the strict rule set in
`tools/oxlint/strict.ts`, which `oxlint.config.ts` loads. Run it after
changing code and fix each finding in the code: do not disable a rule, add an
ignore, or add a cast to make it pass. The set is stricter than a usual React
setup: no `as` casts, `any` or `console`; named imports, not `import * as`;
return types on exports; braces on every `if`; explicit conditions
(`value !== null`, not `value`). Some rules read types, so fix type errors
first. `oxlint.config.ts` turns off the rules the starter files and
`src/components/ui/` break as shipped: add nothing to those lists. Both
tools skip companion apps (`expo/`, `mobile/`, `desktop/`) and agent tooling
folders. The script reports ESLint errors only;
formatting is a warning, which `bunx eslint .` shows and `bunx eslint --fix .`
applies. Oxlint runs only after ESLint passes. The rules
belong to this project, so change one only when the user asks for a different
standard. Only Oxlint loads `tools/oxlint/`, `@cloudflare/oxlint-config`,
`@oxlint/plugins` and `oxlint-tsgolint`, so keep them even when a tool reports
them unused.

## Architecture

- `src/design-system/reading-room/` is a local port of the design system from the Lovable project "The Reading Room": `tokens.css` is copied as-is and components are rewritten to pass this project's lint. Why: the original components use casts the lint forbids.
- Style with `--pb-*` tokens only; app-specific classes use the `kr-` prefix in `src/styles.css`. The Google button colours, the darker `--pb-accent` override in `:root` and the token values of the dark theme block are the only raw-hex exceptions. Why: the design system forbids raw colours; Google's brand rules require its own.
- Dark theme: `src/lib/theme.ts` (mode auto/light/dark in cookie `ig-theme`, head script `THEME_SCRIPT`, button `ThemeSwitch` next to `LangSwitch`) puts `data-theme="dark"` on `<html>`; the `html[data-theme="dark"]` block in `src/styles.css` redefines the `--pb-*` tokens, and a part that still looks wrong gets its own `html[data-theme="dark"] .kr-...` rule next to its light styles. Orange text uses `--pb-accent-ink`, orange backgrounds `--pb-accent`. Canvas drawings read colours from the tokens at draw time. Которыб stays light (`followsTheme`). Why: the owner asked for a dark theme that follows the device by default (2026-12-30).
- Onboarding decisions live in `src/lib/onboarding.ts` as pure functions with tests in `src/test/onboarding.test.ts`; components never re-implement them. Why: the owner reviews these rules.
- Answer checking in `src/lib/game/answer.ts` must stay identical to `norm()` in the ru-catfishing source. Why: guesses are matched by hash against shipped answers.
- Sign-in is real: `src/lib/account/` talks to the shared games-accounts Worker at `/api/*` (same origin on imangulov.uk) and syncs the original `<GAME.id>_day<N>` records. Where `/api/me` is not the API (workers.dev preview, `bun run dev` without `wrangler dev` of games-accounts on :8787) the sign-in button is hidden. Other player state still lives in localStorage (`src/lib/game/player.ts`).
- The `ScenarioBar` under the game is preview-only tooling for reviewing player states. Why: it must not be mistaken for product UI.
- Routes mirror the original site: the hub of all games is `/`, Которыб lives under `/kotoryb` (game, `archive`, `results`, `stats`), and an archive day is `?day=N`. Why: the owner reviews each page against the live site.
- Day files in `public/days/` are copies of the original project's days, loaded in the browser through `dayQuery`; never import them into `src`. Why: megabytes of text must stay out of the server bundle.
- Other players' numbers come only from `src/lib/game/community.ts` (generated demo data), and every screen that shows them carries a visible «демонстрационные» note. Why: this project has no server, and invented numbers must not pass for real ones.
- Day numbering and statistics follow the original project's rules in `src/lib/game/calendar.ts` and `computeStats`, with tests in `src/test/game-days.test.ts`. Why: scores and streaks must match what players see on the live site.
- Magic UI components come from the `@magicui` registry in `components.json` via `bunx --bun shadcn@latest add @magicui/<name>` and land unmodified in `src/components/ui/`. Why: the original registry source stays traceable and updatable.
- Answer pictures come only from the Russian Wikipedia summary API through `wikiImageQuery` in `src/lib/game/wiki-image.ts`, fetched in the browser after the answer is revealed. Why: the owner chose Wikipedia over image search for free, clearly licensed pictures, and an earlier request would leak the answer.
- Scaling lives in the "Layout scale" block of `src/styles.css`: `--kr-*` `clamp()` tokens in container units, container queries at 700px and 1040px, `auto-fill` card grids, fixed-ratio frames for pictures of unknown size; no per-screen pixel sizes or viewport media queries. Why: one rule set must cover every game and screen size.
- Every game other than Которыб is a prototype of the day's core loop: pure rules in `src/lib/games/<game>.ts` with tests in `src/test/`, a component under `src/components/games/`, the shared `GameShell`, state through `useGameDay`, data copied from the original repo into `public/games/<game>/` and loaded in the browser. Why: one frame for all games, and megabytes of days stay out of the bundle.
- The «Куда летим?» map draws the original game's Natural Earth outlines (`public/games/kuda-letim/world.json`) with `d3-geo` in the original's two projections; never hand-draw or restyle the geography. Why: the design system forbids redrawing this map.
- The short text under a Которыб answer comes from `wikiAboutOf` in `src/lib/game/wiki-image.ts`: Wikipedia's own words, only trimmed. Why: no invented facts without an approved rewriting source.
- Every game's «Как играть» is an interactive lesson: steps in `src/lib/games/lessons.ts`, checking in `src/lib/tutorial.ts` (tests in `src/test/tutorial.test.ts`), shown through `useTutorial`. The «?» icon button, first on the right of every game header (aria-label «Как играть» / "How to play"), opens the lesson itself; the written rules stay only in the dialog behind the lesson's «Правила текстом» button. Why: the owner replaced walls of text with learning by doing, and asked for one «?» button in every game (2026-12-21).
- Mascots never speak: `mascotReact(game, occasion)` / `mascotPose` in `src/lib/games/mascot-store.ts` only change the pose (images in `src/assets/mascots/`) and count cheers; no speech bubbles or character lines anywhere. Why: the author of the games finds talking characters noise.
- From 1040px a game page is one screen high: narrow title column, framed game panel, parts of a game side by side through the "Wide screens" block of `src/styles.css`; its `min-height` media query is the only viewport query. Why: the owner wants web games without page scrolling, and container queries cannot read height.
- After-answer explanations of Кругозор sorting cards live in `src/lib/games/krugozor-extras.ts`, keyed by quiz id and card text, never in the copied day files; they add text and at most one link, no pictures. Why: day files stay copies of the original, and pictures that carry no information for the task are noise.
- The Которыб text to copy is built only by `shareText` in `src/lib/game/share.ts`: link to the game instead of its name, score, emoji rows, no comment on the result (tests in `src/test/day-winner.test.ts`). Why: the link drives sharing, and the owner removed the closing comment.
- Sorting quizzes of Кругозор show every card at once with one click per card (`GroupsBody`), the remaining count per group (`leftInGroups`) and no streak; orbs fill in parts (`orbParts`) and each wrong answer carries its own mark (`lostAt`). Why: the original gives instant feedback and N actions for N items.
- `bun run check:media` (`scripts/check-media.ts`, list from `mediaToCheck`) opens every link the quizzes add and fails on a broken one; every new link must be reachable through that list. Why: the owner wants media checked by code at release, not by hand.
- Confetti fires from the sides of the screen, never from below, and on every right answer in every game: `mascotReact(game, "good" | "win")` raises the cheer count and the shared `Mascot` shows the burst; games do not fire their own per-answer confetti. Why: one rule for all games, set by the owner.

- No generated pictures or generated texts in games, and no copy that talks to the player, jokes or advises; UI text states a fact or names an action, progress is shown with emoji and fill rather than sentences. Why: product philosophy set by the author of the games for all nine repositories (memory: constraints/product-philosophy).
- Every copied result starts with the link to the original game (`LIVE_SITE` + the game's `path`) and uses short emoji with no rows of empty cells. Why: the link drives sharing.
- The archive (`Archive.tsx`, month calendars from `archiveMonths`) is the page `<game>/archive` (`GameArchivePage`); the calendar button in the `GameShell` header links to it, as Которыб's header does, and the streak line of a finished day lives in `GameShell`, so every game gets them; games do not build their own. Why: one rule for all games.
- Railway pieces are drawn only by `RailPiece` (`boards/Rail.tsx`), in the game and in its lesson; row and column clues show their state by colour alone. Why: tracks must look like tracks, and the original uses colour, not check marks.
- «Куда летим?»: the plane flies along the great circle with the original timing in `WorldMap.tsx`; the route picture is drawn in the browser by `drawRouteImage` (`src/lib/games/route-image.ts`), colours read from the design tokens. Why: the author asked for his flight animation and client-side picture.
- Anagram letters stand on a ring and `poolLeft` removes a letter once it is in the final answer. Why: requested by the author to make guessing easier.
- Daily quiz presentation belongs to shared engine components, never quiz-id-specific selectors: group choices use the same labelled, contrasting Button variants and equal-width wrapping grid for every day's data. Why: layout fixes must automatically cover new quizzes.
- The inspirations catalogue is an internal route using Reading Room controls and original attributed catalogue data in `src/lib/hub/inspirations.ts`; only third-party game links leave the app. Why: catalogue navigation must not switch to the original site's design.
- Homepage sharing uses pure `completedToday` and `hubShareText` in `src/lib/hub/share.ts` (tested in `hub-share.test.ts`), each game's own calendar anchor and shared canonical site constant; refresh stored progress on focus/storage and again before copying. Why: all completed current editions must be shared without archive or unfinished results.
- Validate new game controls against the accessibility skill: native/design-system controls, accessible names, keyboard activation, visible focus, 44px targets, WCAG AA text contrast, and labelled non-colour feedback without redundant visible marks. Why: accessible interaction must preserve the author's minimal UI.
- Keep board positioning separate from animation transforms (ring tiles use CSS translate) and prevent fixed-ratio frames from flex-shrinking; check populated desktop/mobile states, long labels, shuffle and reduced motion before completion. Why: animations and container sizing must not move game pieces over controls.

## News notes

- Every player-visible change in how the site or a game works gets an item on top of `NEWS` in `src/lib/games/news.ts`, in the same commit: a change in one or more games lists their hub ids in `games` and shows once inside each of those games; a change to the whole site has `games: []` and shows once on the hub. Both also go to the changelog page `/devlog`, and only returning players see the note (`GameShell`, `Hub`, component `NewsNote`). Why: the owner wants players told about every change where it happens (decision 2026-12-14).
- Write the text for players, in Russian, one or two sentences: what changed and what it means for them; an apology when it moves their places or habits. Never reuse an id.
- An item about the whole site (`games: []`) or about a game with an English interface (`EN_GAMES` in `src/lib/lang.ts`) also gets `en`: the same text in English. The English site shows only items with `en`, as notes and on the English `/devlog`; the other items stay Russian-only (test `news.test.ts`). Why: the owner saw Russian notes on the English site (decision 2026-12-19).
- No item for small content fixes inside one task: rewording a question, clue or hint, a typo, a corrected fact, a new accepted answer variant, a swapped picture. An item is for new things and for changes to rules, scoring, ranking, UI or navigation. Why: the owner does not want `/devlog` filled with wording edits (decision 2026-12-14).
