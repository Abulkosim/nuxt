# Evidence for nuxt/nuxt#37130

> Written by an AI agent (Claude Code). Human review: pending at the time of writing. Every number and recording here comes from the real runs described below. Nothing was edited by hand.

**Issue:** with a page transition that isn't `out-in`, the new page is on screen while the old one leaves. The default `scrollBehavior` still waits for the old page's leave, so the new page fades in at the old scroll position and then jumps to the top.

**Fix:** `<NuxtPage>` records whether the running page transition is `out-in`. If it isn't, `scrollBehavior` scrolls at `page:loading:end` and doesn't wait. These cases still wait as before: `out-in`, layout transitions, saved positions (back/forward) and hash targets.

## Recordings

Left: Nuxt `main` (`a6ffe6cf7`). Right: the same commit plus the fix. Each clip starts 0.3 s before the click on a page scrolled to the bottom.

| | Chromium | WebKit |
| --- | --- | --- |
| The issue: cross-fade, no mode | ![](gifs/overlap-chromium.gif) | ![](gifs/overlap-webkit.gif) |
| Same, with `scroll-behavior: smooth` | ![](gifs/smooth-chromium.gif) | ![](gifs/smooth-webkit.gif) |
| Transition set only in `app.pageTransition` | ![](gifs/global-chromium.gif) | ![](gifs/global-webkit.gif) |
| Control: `out-in` (should be unchanged) | ![](gifs/outin-chromium.gif) | ![](gifs/outin-webkit.gif) |

## Measurements

`scripts/measure.mjs` samples `window.scrollY` on every animation frame after the click. It reads the `page:transition:finish` time from the app.

**Chromium** (times from the click)

| Navigation | Before: transition ends | Before: scroll starts | After: transition ends | After: scroll starts | After: scroll done | End scrollY before / after |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| A → B, `pageTransition` in page meta, no mode (the issue) | 1125 ms | 1126 ms | 1133 ms | 129 ms | 129 ms | 0 / 0 |
| same, with `app.pageTransition` also set | 1138 ms | 1149 ms | 1141 ms | 138 ms | 138 ms | 0 / 0 |
| g1 → g2, transition only from `app.pageTransition` | 1138 ms | 1168 ms | 1143 ms | 143 ms | 143 ms | 0 / 0 |
| A → B with `html { scroll-behavior: smooth }` | 1131 ms | 1132 ms | 1156 ms | 153 ms | 904 ms | 0 / 0 |
| plain `fade`, no mode, leaving page stays in the flow | 628 ms | 659 ms | 617 ms | 117 ms | 117 ms | 0 / 0 |
| control: A → `/out-in` (`mode: 'out-in'`) | 1138 ms | 1139 ms | 1135 ms | 1136 ms | 1149 ms | 0 / 0 |
| control: A → `/b#section-5` | 1136 ms | 1150 ms | 1144 ms | 1144 ms | 1159 ms | 1400 / 1400 |
| control: B → browser Back to A (saved position) | 1050 ms | 1081 ms | 1051 ms | 1082 ms | 1082 ms | 2210 / 2210 |

**WebKit** (times from the click)

| Navigation | Before: transition ends | Before: scroll starts | After: transition ends | After: scroll starts | After: scroll done | End scrollY before / after |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| A → B, `pageTransition` in page meta, no mode (the issue) | 1061 ms | 1064 ms | 1057 ms | 53 ms | 53 ms | 0 / 0 |
| same, with `app.pageTransition` also set | 1053 ms | 1054 ms | 1079 ms | 76 ms | 76 ms | 0 / 0 |
| g1 → g2, transition only from `app.pageTransition` | 1055 ms | 1061 ms | 1054 ms | 52 ms | 52 ms | 0 / 0 |
| A → B with `html { scroll-behavior: smooth }` | 1068 ms | 1072 ms | 1056 ms | 53 ms | 247 ms | 0 / 0 |
| plain `fade`, no mode, leaving page stays in the flow | 568 ms | 576 ms | 557 ms | 55 ms | 55 ms | 0 / 0 |
| control: A → `/out-in` (`mode: 'out-in'`) | 1075 ms | 1081 ms | 1073 ms | 1078 ms | 1083 ms | 0 / 0 |
| control: A → `/b#section-5` | 1054 ms | 1055 ms | 1060 ms | 1062 ms | 1071 ms | 1400 / 1400 |
| control: B → browser Back to A (saved position) | 1021 ms | 1028 ms | 1023 ms | 1031 ms | 1031 ms | 2210 / 2210 |

What the table shows:

- Before: in every case, the scroll starts only after the transition ends (about 1.1 s), as one jump of about 2200 px.
- After: with a transition that isn't `out-in`, the scroll happens at the start (50 to 150 ms). With CSS smooth scrolling, it glides while the new page fades in.
- Controls (`out-in`, hash, Back) are unchanged: same timing, same end position.
- **Behavior change to know about:** with a plain `fade` and no `position: absolute` on the leaving page, both pages stack in the layout during the transition. The old page now jumps to the top at the start of the fade, instead of the jump happening at the end. [Vue's docs](https://vuejs.org/guide/built-ins/transition#transition-modes) say elements animated at the same time need `position: absolute` to avoid this layout issue.

## Unit tests

`test/nuxt/router.options.test.ts` gets a new block with 6 tests. On `main`, the 3 "scroll before the transition ends" tests fail and the 3 controls pass (`results/unit-tests-on-main.log`). With the fix, all 22 pass (`results/unit-tests-with-fix.log`).

Each guard was also checked by breaking it on purpose. Each break failed its own test:

- dropping the saved-position guard
- dropping the hash guard
- never flagging `out-in`
- letting layouts skip the wait

Also run: `pnpm test:runtime` (705 passed), `pnpm test:bundle` (21 passed, sizes unchanged), `pnpm typecheck`, and eslint on the changed files.

## Known limits (same as `main`)

- A nested page can fire `page:loading:end` before its parent's async sibling resolves. The scroll then runs while the old page is still shown. With no transition, `main` already does this. With the fix, transitions that aren't `out-in` behave the same way.
- An interrupted `out-in` navigation, or two overlapping leaves, share one transition promise. The new flag lives and dies with that promise, so timing there matches `main`.

## Rerun it

1. Put `repro/` in the Nuxt repo as `.repro-37130/`. The pages are adapted from the reporter's repro (timbtimbtimb/nuxt-overlap-transition-scroll), plus extra control pages.
2. Start the servers with `scripts/servers.sh`.
3. Run `scripts/run-all.sh <outDir>`.

The scripts hold absolute paths from the machine they ran on. Change them to your clone first.

Setup: macOS 26.7.3 (arm64), Node 24.15.0, Playwright 1.65.2 (Chromium 159, WebKit 27.2), headless, 900×700 viewport.
