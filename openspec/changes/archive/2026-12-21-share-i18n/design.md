# Design

## Context

`packages/shared` holds raw TypeScript with no build step. It may not import Paraglide, Svelte, `$lib` or a platform
SDK, and its only web global is `URL` (`packages/shared/AGENTS.md`). The parent plan is `add-native-app`, decision 19:
one catalogue in the library, one compiled runtime per app, helpers shared.

What exists now, all but the last three under `apps/web/src/lib/ui/i18n/`:

- `relativeTime.ts` takes `locale` as an argument in every formatter. It imports Paraglide for the `Locale` type and one string,
  `m.time_justNow` in `formatUploadedAt`, whose only caller outside its test is `timeAgo` in `ago.svelte.ts`. `DAY_MS`
  lives in it, and server modules and `apps/web/src/lib/sync/powersync/queue/queue.ts` import it. A private `perLocale`
  caches formatters by locale.
- `collator.ts` reads `getLocale()` in `nameCollator` and keeps its own per-locale `Map`. `sortByName` has two
  overloads; every caller outside the tests passes `id`. It uses `toSorted`, which the library's ES2022 `lib` lacks.
- `units.svelte.ts` mixes a `$state` override, `$app/environment`, `navigator.language` and `getLocale()` with pure
  formatting. It has no test.
- `formatMetres` in `apps/web/src/lib/map/base/map.ts` formats a distance. It reads `getLocale()` and
  `isImperialLocale()`, and no message. `pickDistanceUnit` beside it picks the unit and the rounding; only
  `formatMetres` and the test use it. #1300 does not name them; the native map needs them.
- The profile header formats counts with `new Intl.NumberFormat('en', { maximumFractionDigits: 1, notation: 'compact' })`,
  always in English, because German abbreviates nothing below a million.
- `ProfileView.svelte` and the account deletion page each build a conjunction `Intl.ListFormat`. `style: 'long'` in
  the first is the default, so both read the same.

Reads, writes and remote functions: none change.

## Decisions

### 1. The catalogue sits at the top of the shared package

`packages/shared/messages/*.json` and `packages/shared/project.inlang/settings.json`, moved unedited. The `pathPattern`
in `settings.json` is relative to the project's parent folder, so it still resolves. Compiled from both places, the
runtime is the same file for file, except the path its generated README prints.

The apps read the catalogue by file path when they compile, so it gets no entry in `exports`. The library itself never
imports it.

Every place that names the old path:

| File                                    | What names it                          |
| --------------------------------------- | -------------------------------------- |
| `apps/web/vite.config.ts`               | `project` of `paraglideVitePlugin`     |
| `apps/web/package.json`                 | `generate:paraglide`                   |
| `package.json`                          | `machine-translate`                    |
| `AGENTS.md`                             | the root's contents, and the i18n rule |
| `.agents/skills/add-i18n-keys/SKILL.md` | the rules, the steps and the example   |
| `openspec/config.yaml`                  | the line on user-facing strings        |

CI, `.prettierignore`, `eslint.config.js`, `.fallowrc.jsonc` and the deployment scripts do not name it.

### 2. A helper is given its string and its locale

The library cannot call Paraglide, so a helper takes what it needs as an argument, as `relativeTime.ts` already does
with `locale`. `locale` is a `string`: the library does not know which languages an app compiled.

`formatUploadedAt(timestamp, now, locale, justNow)` takes the finished text for "just now". `timeAgo` passes
`m.time_justNow()`. The native app passes the same key from its own runtime.

Rejected: `RelativeTimeFormat` for zero seconds. It reads "now" and "jetzt", not today's "just now" and "gerade eben".
Rejected: a function argument. The string costs one message call, and only `timeAgo` asks.

`DAY_MS` stays in `relativeTime.ts`, which then imports only `#i18n/perLocale`. #1263 can import it with no Paraglide
in reach.

### 3. One per-locale cache

`perLocale` moves out of `relativeTime.ts` into `packages/shared/src/i18n/perLocale.ts`. The time formatters, the
collator and the list helper use it, and the collator's own `Map` goes.

### 4. The library holds the rules, the web app binds the locale

- `relativeTime`: today's names; only `formatUploadedAt` changes.
- `collator`: `nameCollator(locale)`, `sortByName(rows, locale, id, direction)`. The overload without `id` goes: only
  tests use it.
- `units`: `isImperialRegion(region)`, `formatCelsius(celsius, locale, imperial)`, `formatHumidity(humidity, locale)`,
  `formatConditions(temperature, humidity, locale, imperial)`, `temperatureField(locale, imperial)`,
  `formatMetres(metres, locale, imperial)`. `pickDistanceUnit` moves with the last one and is no longer exported.
- `list`: `formatList(items, locale)`.
- `count`: `formatCompactCount(count)`.

The web's `collator.ts` keeps `nameCollator()`, `byNameOrder()`, `sortByName(rows, id, direction)` and
`compareNames(a, b)`, each one line over the library with `getLocale()`. `byNameOrder` is TanStack DB's shape and
`compareNames` is one call, so neither goes into the library.

The web's `units.svelte.ts` keeps the override, `setUnitPreference` and `isImperialLocale`, which still answers metric
on the server, and passes the browser's region to `isImperialRegion`. The formats and `temperatureField` keep their
names and signatures there. So the importers of both files do not change, as with `ago.svelte.ts` today.

`map.ts` keeps `formatMetres(metres)` as one line over the library with `getLocale()` and `isImperialLocale()`, so
`formatDistance` and every importer stay as they are. `haversineMetres` and `Coords` stay there.

`relativeTime.ts` gets no binding: its importers already pass the locale, so they import the library directly.

Rejected: repointing every collator and units caller to the library. Each would add a `getLocale()` call and could
forget the user's unit setting.

`isImperialRegion` takes a region code or `undefined`. The web takes it from `Intl.Locale(...).maximize()`; the native
app passes the device's region.

### 5. Compact counts without `Intl`

`formatCompactCount(count)` takes no locale. The header is always English today, and "no visible change" keeps it so in
both languages. It writes a count below 1,000 as it is, then rounds to tenths of a thousand with `K`, and from the
value that would round to `1000K`, tenths of a million with `M`. It rounds `count / 100` and divides by 10 after, so
1,150 gives `1.2K` as `Intl` does; `toFixed(1)` on 1.15 would give 1.1.

Its input is a count: a whole number, not negative. From a billion on it differs from `Intl` (`1000M`, not `1B`), and a
`shortcut:` comment says so. The test compares it with Node's `Intl` compact format, so the reference is independent.

### 6. The shared tests run in UTC

`packages/shared/vitest.config.ts` pins `TZ` to `UTC`, as the web config does. Without it the moved
`relativeTime.test.ts` fails on a machine in another zone: some cases read the local day, and its zone cases put back
an unset `TZ`, which moves the zone for the cases after them.

The web's Stryker config skips that test, because Stryker's worker threads ignore a changed `TZ`. The entry goes with
the move. A trial with the shared package's own Stryker config, this module and this test finished: 112 mutants, 92 killed. The
web config's comment expects a failure there, and it does not happen for this file. Its two zone cases then run in the
thread's zone and prove nothing; the normal run still proves them.

## Risks

- _A stale path nobody noticed._ A fresh compile, a production build and a grep for the old paths cover it.
- _A leftover `project.inlang/` at the root of existing checkouts_ (Paraglide's ignored cache). Harmless; delete it.
- _`ui/i18n/collator.ts` keeps its path while its body moves_, so `git log --follow` on the library file stops at the
  move. `git blame -C` finds the lines. `relativeTime.ts` and its test move as renames.
- _`packages/shared/package.json` is also edited by #1262 and #1364._ This change only adds one line to `exports` and
  one to `imports`.
- _#1364 also edits `add-native-app/design.md`._ This change touches decision 19 and the distance
  helpers in decision 37 only.
