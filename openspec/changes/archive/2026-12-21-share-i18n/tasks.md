# Tasks

"Shared tests" means `npx vitest run` in `packages/shared`; "web tests" means `npx vitest run --project browser <files>` in
`apps/web`. Every new test is seen red once by breaking the code it covers. A group is one commit.
"F1.1" to "F1.3" are the task numbers in issue #1300.

Tests sit on the library's exported functions only. Each group's "Test first" line names what is written and seen red before
the code: one test, then its code, then the next. "Subtract" names code that goes instead of moving.

## 1. Message catalogue (F1.1)

Test first: none. A move of data has no behaviour to test; the fresh compile in 1.1 is red until every path is right.

- [x] 1.1 Move `messages/` and `project.inlang/settings.json` to `packages/shared/` with `git mv`, unedited, and point `apps/web/vite.config.ts`, `generate:paraglide` in `apps/web/package.json` and `machine-translate` in the root `package.json` at them (modify). Verify `npm run check -w @grnyte/web` and `npm run build -w @grnyte/web` pass after deleting `apps/web/src/lib/paraglide/`, so a runtime compiled earlier cannot hide a wrong path.
- [x] 1.2 Correct the path in `AGENTS.md`, `.agents/skills/add-i18n-keys/SKILL.md` and `openspec/config.yaml` (modify), and say in `packages/shared/AGENTS.md` that the catalogue lives in the package, each app compiles its own runtime from it, and a library helper takes its string or locale as an argument. Verify a grep for `messages/` and `project.inlang` outside `openspec/changes/`, `prototypes/` and `infra/email/messages` finds only the new path.
  - Apply note: `packages/shared/project.inlang/settings.json` keeps `./messages/{locale}.json`, which is relative and correct.
  - Apply note: the web's mutation run copies `apps/web` into a sandbox, where the relative `project` path already points elsewhere. Run `npm run test:mutation -w @grnyte/web -- --dryRunOnly` before and after 1.1; the result must not change.

## 2. Times (F1.2)

Test first: the "just now" case passes its own text ("a moment ago") and expects it back, red while the function still asks
Paraglide. The other cases stay green through the move.

- [x] 2.1 In the web's `relativeTime.ts`, add the `justNow` argument to `formatUploadedAt`, type its locale `string` and drop both Paraglide imports; pass `m.time_justNow()` in `ago.svelte.ts`; pass the text in `relativeTime.test.ts` (modify). Verify the web test passes, and no Paraglide import is left in `relativeTime.ts`.
  - Apply note: the "just now in German" case now only echoes its argument, so drop it. 7.4 covers the German text.
- [x] 2.2 Add `./i18n/*` to `exports` and `#i18n/*` to `imports` in `packages/shared/package.json`, one added line each, and pin `TZ: 'UTC'` in `packages/shared/vitest.config.ts` (modify). Move `relativeTime.ts` and its test to `packages/shared/src/i18n/` with `git mv`, their code unedited, and repoint every importer (modify). Remove the test's entry from `THREAD_HOSTILE_TESTS` in `apps/web/stryker/vitest.config.ts`. Verify both typechecks are clean, no file imports `$lib/ui/i18n/relativeTime`, and the shared tests pass with `TZ=Pacific/Auckland` set in the shell, where they fail without the pin.
- [x] 2.3 Take `perLocale` out of `relativeTime.ts` into `packages/shared/src/i18n/perLocale.ts` (create), and correct the comments that name web files or Paraglide. Verify the shared tests and `npm run check` in `packages/shared` pass.

## 3. Name order (F1.2)

Test first: the Swedish case in 3.1. Subtract: the `sortByName` overload without `id`, which only tests use, and the
collator's own `Map`.

- [x] 3.1 Create `packages/shared/src/i18n/collator.ts` with `nameCollator(locale)` over `perLocale` and `sortByName(rows, locale, id, direction)`, and move `collator.test.ts` beside it without its Paraglide mock. Add a case that the given locale decides: in `sv`, "ärger" sorts after "Zecke". Verify the shared tests pass, and the new case is red when the collator ignores its argument.
  - Apply note: the moved cases pass `de` and an `id`, which they leave out today. `toSorted` becomes `[...rows].sort`, or the shared typecheck fails.
- [x] 3.2 Reduce the web's `collator.ts` to the bindings of design 4 (modify). Verify the web typecheck and `routes/sort.test.ts` under `areas/[id]` pass with no importer changed.
  - Apply note: that test reaches `nameCollator` only. The other bindings are covered by the typecheck, the e2e suite and 7.4.

## 4. Units (F1.2)

Test first: the format cases of 4.1, with literals recorded from today's `units.svelte.ts` before it changes, since it has no
test. Then the distances of 4.3, recorded the same way from `map.ts`. Red for the missing module or function. Subtract: the
export of `pickDistanceUnit`, which only its test uses.

- [x] 4.1 Create `packages/shared/src/i18n/units.ts` and `units.test.ts`: `isImperialRegion` for US, GB, DE and `undefined`; Celsius, Fahrenheit and humidity in en and de (German puts a plain space before `°C` and a no-break space before `%`); `formatConditions` with both, one and no value; `temperatureField` in both systems, converting there and back. Verify each case is red when its rule is broken.
- [x] 4.2 Reduce `units.svelte.ts` to the override, the region and the bindings of design 4 (modify). Verify the web typecheck passes with no importer changed.

- [x] 4.3 Move `formatMetres` and `pickDistanceUnit` from `apps/web/src/lib/map/base/map.ts` to `packages/shared/src/i18n/units.ts`, taking the locale and the unit system, and leave the binding of design 4 in `map.ts` (modify). Replace the `pickDistanceUnit` cases of `map.test.ts` with `formatMetres` cases in `units.test.ts`: 4 m stays "4 m", 96 m "96 m", 104 m "100 m", 1,000 m "1 km", 1,500 m "1.5 km" and in German "1,5 km", 18,400 m "18 km", and in imperial 4 m "13 ft", 304.8 m "1,000 ft" and 1,609.344 m "1 mi". Verify the shared tests, `map.test.ts` and the web typecheck pass with no importer changed.

## 5. Lists and counts (F1.3)

Test first: `1100` reads `1.1K`, then the comparison with `Intl`; for lists, three names in German. Subtract: the
formatter kept in `$derived` in `ProfileView.svelte`, since `formatList` caches it.

- [x] 5.1 Create `packages/shared/src/i18n/list.ts` and `list.test.ts`: none, one, two and three names in en ("Ann, Bo, and Cy") and de ("Ann, Bo und Cy"). Use `formatList` in `ProfileView.svelte` and `settings/account/delete/+page.svelte` (modify). Verify neither file builds an `Intl.ListFormat`.
- [x] 5.2 Create `packages/shared/src/i18n/count.ts` and `count.test.ts`, comparing with `Intl`'s English compact format for every whole number to 20,000 and around 999,950, 1,000,000 and 1,150,000, plus the literals `1.1K` and `11K`. Use it in `ProfileHeader.svelte` and shorten the comment there (modify). Verify the test is red when it rounds with `toFixed(1)`.

## 6. Parent plan

- [x] 6.1 In `add-native-app`, `design.md` decisions 19 and 37 and the matching lines of `proposal.md` (modify): name where the catalogue and helpers now are, that the app passes its "just now" text, its locale and `isImperialRegion`'s region, that compact counts take no locale, and that `formatMetres` is in the library while `haversineMetres` still has to move. Verify `openspec validate add-native-app` passes.
  - Apply note: decision 37 also names `pickDistanceUnit`, which is now private to the library; drop it there.

## 7. Verification sweep

- [x] 7.1 Over the touched paths: `npx prettier --write`, `npx eslint`, the shared tests, the web `browser` and `server` projects, both typechecks, `npm run lint:unused`, `lint:duplication`, `lint:health` (`npm run lint:baseline` only for entries the moves made stale), and a production build. Verify all clean.
- [x] 7.2 Run the shared mutation tests over `src/i18n/`. Verify the survivors are listed under this task, for the pull request to copy.
  - Result: 232 mutants, 204 killed, 20 survived, 8 not covered. None is a bug.
    - No visible change: the rounding limits in `units.ts` (`<` against `<=` at 100 m, 300 ft and 10) and the `undefined`
      check in `isImperialRegion`, which the types need; the cache in `perLocale.ts`, which only saves work;
      `ListFormat`'s `type`, whose default is the value given; `sortByName`'s default direction.
    - Gaps the move brought along, as untested before it: `formatDate` and `localIsoDay`, a nameless row's exact place
      in `sortByName`, and in `relativeTime.ts` the exact limits of an hour, a day and a week, `numeric: 'auto'` for
      hours, and the UTC branch, which a test zone of UTC cannot tell from the local one.
- [x] 7.3 Run the e2e suite from `apps/web`. Verify it passes.
  - Result: all 32 passed, over two runs. In the full run 31 passed and `invite.spec.ts` failed, because that dev server had
    no mail key and dropped the mail. `invite.spec.ts` passed alone against a server with the key.
- [x] 7.4 Drive, at 375x667 and 1280x800, in light and dark, in en and de: a profile with a first-ascensionist list and its counts, the account deletion page for a user who owns two regions, an ascent with temperature and humidity, the length of an approach path in the parking editor in both unit systems, and something posted less than a minute ago ("just now", "gerade eben"). Verify each reads as on `develop`, with no console errors.

## Workflow follow-up

- Tell #1263 that `DAY_MS` is `@grnyte/shared/i18n/relativeTime`.
