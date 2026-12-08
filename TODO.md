# TODO: new design (imangulov-games)

State on 2026-12-06: the Lovable prototype (ru-catfishing commit 28b23c9, `lovable-preview/`) is live at the root of
imangulov.uk; the previous SvelteKit design is served unchanged under `imangulov.uk/alt/`. What the prototype does not
do yet is listed below. Sources: `TRANSFER.md § Ограничения`, `AGENTS.md § Architecture`, `roadmap.md`, and the checks
made during the move (noted per item).

Each game item is one task for one agent: compare with the original repo, wire the real thing, keep tests green
(`bun run lint && bun run test && bun run build`), render-check desktop + mobile.

## P0: players lose nothing

Owner's rule (2026-12-06): stats and everything else come straight from the old games' data, for continuity.
Where the new design assumes a new statistic, change the design to show what the old game shows now.

- [x] **Progress carry-over.** The new app keeps progress in its own keys (`kotoryb_preview_v2` in
      `src/lib/game/player.ts:5`, `games_preview_v1` in `src/lib/games/progress.ts:3`) and does not read the live keys
      `<GAME.id>_day<N>`. Result: on the new root every returning player sees 0 streak / 0 played. Old data is intact
      (old design at /alt/ still shows it). Read the old keys (one adapter per game, GAME.id table in each repo's
      `app/src/lib/game/index.js`) and write finished days back in the same format.
- [x] **Real sign-in.** Done 2026-12-06. `src/lib/account/` (client, sync, merge) ports the originals'
      `platform/account.js`: `/api/me`, Google + mail sign-in, logout, per-day sync of the original
      `<GAME.id>_day<N>` records with the same `acct_*` keys. Sign-in is hidden where `/api/me` is not the API
      (workers.dev preview). Checked locally with `wrangler dev` of games-accounts (mail link from the log):
      sign-in, push, pull after clearing the browser, sign-out. Personal cabinet and friends stay old pages
      (`/account/`, `/friends/`). Google sign-in not tried locally (needs the OAuth client secrets).
- [x] **Stats exactly as the old games.** Done 2026-12-06. End screen: the streak line now follows the originals'
      `platform/streak.js` (finished on its date or the next one; archive catch-up does not count), read straight
      from the original `<GAME.id>_day<N>` records (`src/lib/legacy/streak.ts`), with «рекорд N» and the archive
      note; shown only in Кругозор, Куда летим, Акросстих, as in their `routes/+page.svelte`; Морской бой, Рельсы
      and both anagrams never showed it, so it is gone there. Hub cards already match the old hub
      (ImangulovA.github.io `index.html` `currentStreak` / `playedCount`). Которыб stats already match
      game-designer `lib/stats.js`. Per-game stats pages of the seven games (finished, finish rate, streaks,
      time, score) come with the P1 per-game items; time needs the play timer.
- [x] **Answer acceptance parity (BEFORE RELEASE).** Done 2026-12-06, ported from each original:
      Кругозор Roman/ordinal numerals as digits + "a typo never changes the number" (krugozor logic.js `numeral`,
      `matches`); Акросстих parts of a hyphenated fact word open alone (acrosstikh engine.js `buildTargets`);
      Latin-layout keys in Акросстих and Куда летим (`src/lib/games/latin-keys.ts`, originals' `LATIN`).
      Already at parity: Кругозор typo tolerance and «→ — / ()» variants, Анаграмма `accept` list.
      Short forms without titles and English names come from each item's `alt` data, not code.
      Then widened on purpose (owner 2026-12-06: a false accept is far better than a false reject):
      `src/lib/games/lenient.ts` -- й/и э/е ъ/ь, doubled letters, typos 1/2/3 from 5/7/11 letters with swaps,
      any word order, extra words, first or last name alone, English layout, Latin spelling of Russian.
      Used by Кругозор, Которыб (fallback on the article title after the hash check), Акросстих (closest
      clue answer on Enter), Куда летим (closest city on Enter when nothing is suggested).
      Cost on Кругозор data: answers of the same quiz accepted for each other 6/3146 = 0.19% (re-measured 2026-12-06 after `sync:days`)
      (леопард/гепард; the rest are arrow pairs nobody types). Owner 2026-12-06: стол/стон/сток must stay
      apart, so up to 4 letters (after doubled letters merge) must be exact.
- [x] **Real results and stats: Которыб.** Done 2026-12-06. Table and end-screen place from `/api/results`
      (`src/lib/results/client.ts`), per-article shares, the stats page block and `/open` from the stats Worker
      (`src/lib/game/stats-api.ts`, used only on imangulov.uk or with `VITE_KOTORYB_STATS_API`). Same keys and wire
      format as the old app, so old and new designs share one table. Demo data (`community.ts`) removed.
- [x] **Play timer.** Done 2026-12-06. `src/lib/game/timer.ts` (the originals' `platform/timer.js`: counts only
      while the tab is visible), started at the first save of a day, stopped on finish; `elapsedMs` lives in the
      day entry and is written back to `record.elapsedMs` and `result.ms`. Shown only on the end screen
      («Время: M:SS», owner 2026-12-06), no live clock. As in the original, a first-move win can be under 3 s.
- [x] **Results for the other 7 games.** Done 2026-12-06. `src/lib/results/games.ts` ports each original
      `GAME.scoreOf` / `outcomeOf` / `resultCols` / `scoreLabel`; the end screen sends the day and shows the place
      (`DayReport.tsx`), tables at `/<game>/results` (`GameResults.tsx`). Stats Worker `/start` + `/finish` for
      anagram, ru-anagram, battleships, train-tracks (`src/lib/results/stats-events.ts`, same `_sent_` keys and
      `_cid`, imangulov.uk only or `VITE_GAME_STATS_API`). Local e2e 2026-12-06: battleships day 156 posted
      (score 45 = 50 - (1 + 4)), place 1 of 1, table row and both stats events seen.
- [x] **Rules parity per game.** Checked 2026-12-06 against each original `app/src/lib/game/` (index.js
      `shareLine`, engine / logic / scoring files). Day numbering: every anchor equals
      `platform/prompt.js` `ANCHORS`, and `dayIndexSince` is the DST-safe `platform/days.js` `todayIndex`.
      Rules and scoring already matched: Кругозор (hearts, free play, orb thresholds 2/5/10, 6 of 12 wins),
      Куда летим (15 flights, hint order length/letter/direction, clue choice), Рельсы and Морской бой
      (win checks), both anagrams (20 points and every cost of `scoring.js`, hint marks).
      Fixed to match: Акросстих give-up line showed all letters instead of `knownBeforeGiveUp`, and its
      squares lost 🟦 (clue opened by fact words or the key); Куда летим «не нашёл»; Рельсы and Морской бой
      share the difficulty dot (`TIER_EMOJI`), Морской бой also «50/50»; anagrams share the result emoji
      (🐗🤯 / 🎊 / 👍) and the original layout. Board shares start with the link (AGENTS.md rule), not the
      English title of the original.
      Акросстих now counts a short fact word inside a longer one at once while typing, as the original
      (`engine.js` `held`).
      Left as is: no time in any share text (play timer, below); Которыб share text was changed on purpose by the owner.

## P1: per game (one agent each)

For every game: real day data instead of the snapshot in `public/games/<game>/` (decide: copy at build from the game repo,
or fetch from the game's Pages site), archive + per-day results table + stats pages (roadmap: "без архива, статистики и
таблицы дня" for the seven non-Kotoryb games), owner (`user.admin`) can open future days.

Done 2026-12-06 for the seven non-Kotoryb games: `bun run sync:days` (`scripts/sync-days.ts`) copies the days from
the game repos next to this one (`../<repo>`, or `DAYS_SRC`) into `public/games/<folder>/` and writes
`src/lib/games/day-ranges.json`; `--check` fails when the copy is behind. Кругозор pictures are copied too
(`public/games/krugozor/img`, about 28 MB) since the Lovable asset paths 404 on workers.dev. Owner (`user.admin`)
opens days after today up to the last synced day, marked «превью» (`src/lib/games/day-ranges.ts`, port of
`platform/unlock.js`; the `?unlock=` password is not ported). Pages `/<game>/archive` and `/<game>/stats`
(`GameArchivePage`, `GameStatsPage`, port of `routes/stats/+page.svelte`). Left: days before 0 (anagrams from -34,
boards -1) open by `?day=` but are not in the archive calendar; Акросстих unfinished days are not written back, so
they are missing from its stats.

- [x] Которыб (ru-catfishing): `sync:days` copies `game-designer/app/src/lib/days/` to `public/days/`; `LAST_BUILT_DAY` reads the synced range (2026-12-06).
- [x] Кругозор (krugozor)
- [x] Куда летим? (destination_unknown)
- [x] Акросстих (acrosstikh)
- [x] Рельсы-рельсы (train-tracks)
- [x] Морской бой (battleships)
- [x] Анаграмма дня (ru-anagram-daily)
- [x] Anagram Daily (anagram-daily, English): check the UI language of this one; the new app is Russian-only.

## P1: site pages still on the old design

Served from GitHub Pages through the fallback (new app 404 -> Pages), so they work but look old:
`/account/`, `/friends/`, `/u/` (public profile), `/me/`, `/privacy/`, `/research/`. Roadmap: "ждут решения
владельца". Also old subpages of games (`/battleships/archive`, `/krugozor/results`, ...) fall through to the old
design at their old path until the new app has them.

## P2: from the prototype's own roadmap (`roadmap.md`)

- [ ] Pictures for answers in Кругозор, Акросстих, anagrams.
- [ ] Hub game illustrations are 160 px; bigger sources for large screens.
- [ ] «Как это сделано» (internals.html) page: owner's decision.
- [ ] Three Sporcle links answer 403 to `bun run check:media`; check by hand.
- [ ] Kotoryb answer descriptions in plain language: needs an approved rewriting source (owner's decision).
- [ ] Results tables: a player's name opens their public profile (name, games, streaks) with «Добавить в друзья». Tables `friends`, `friend_requests` already exist (games-accounts `src/friends.js`). From a player's feedback, 2026-12-08.

## Housekeeping

- [x] Root `<head>` still says `author: Lovable`, `twitter:site: @Lovable` (`src/routes/__root.tsx`). Done 2026-12-06: author = Амаль Имангулов и Татьяна Придченко, twitter:site removed.
- [x] `ScenarioBar` (preview-only state switcher) hidden on the live site; shown with `?scenarios=1` (2026-12-06).
- [x] Scenario mode removed from the code: `ScenarioBar`, `scenarioPlayer`, the game-page «Для просмотра» restart panel, `reportingAllowed` (2026-12-06).
- [ ] Lovable error reporting (`src/lib/lovable-error-reporting.ts`) only calls `window.__lovableEvents` /
      `__lovableReportRuntimeError` if present, so off Lovable it reports nothing: add own error reporting if wanted.
- [x] Google Fonts are loaded from fonts.googleapis.com: self-host Onest (no third-party CDN rule). Done 2026-12-06: `@fontsource/onest`, imported in `src/styles.css`.
- [ ] Old-design link (`src/components/site/OldDesignLink.tsx`): remove once the old design is retired.
- [ ] Untie the build from Lovable (next session): `vite.config.ts` builds through `defineConfig` from
      `@lovable.dev/vite-tanstack-config` (`package.json`, `bun.lock`, the last entry in `bunfig.toml`
      `minimumReleaseAgeExcludes`); replace it with an own Vite config (tanstack-start, react, tailwind,
      tsconfig-paths), then drop the package. Same pass: the error-reporting item above.
- [x] Lovable leftovers removed 2026-12-06: README template, `AGENTS.md` LOVABLE block, unused `@lovable.dev/*`
      excludes in `bunfig.toml`, Lovable Cloud/Auth/Emails ignores in `eslint.config.js` / `oxlint.config.ts`,
      Lovable Cloud comment in `src/start.ts`.
- [ ] If the wife connects this repo to her Lovable project: no force-push / history rewrite (`AGENTS.md`).
