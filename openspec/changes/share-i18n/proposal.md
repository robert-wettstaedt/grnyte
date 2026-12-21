# Proposal

## Why

The native app (#1155) must show the same words, times, name order, units and counts as the web app. The message
catalogue sits at the repository root and the formatting helpers sit in the web app, where they read Paraglide,
Svelte state or the browser. The native app cannot import them there. The upload queue (#1263) also needs `DAY_MS`
from a module that does not pull in Paraglide.

## What Changes

- **Message catalogue.** `messages/` and `project.inlang/` move into `packages/shared/`. The web app compiles its
  Paraglide runtime from there, with the same strategies and into the same folder.
- **Times.** `relativeTime.ts` moves whole. Its one translated string, "just now", becomes an argument.
- **Name order.** The collator and the sort move and take the locale as an argument.
- **Units.** The temperature, humidity, conditions and distance formats move and take the locale and the unit system as
  arguments. The user's setting and the browser's region stay in the web app.
- **Lists and counts.** One list helper replaces the two inline conjunction lists. One count helper replaces
  `notation: 'compact'` in the profile header, which Hermes on iOS lacks.
- Every file that names the catalogue's old path is corrected.

Nothing a user sees changes, so there is no spec delta.

## Non-goals

- The "or" list in `apps/web/src/lib/infra/email/messages/account.ts`. It runs on the server only, no native code
  builds a mail, and it is another kind of list. It keeps its `Intl.ListFormat` call.
- Measuring a distance (`haversineMetres` in `apps/web/src/lib/map/base/map.ts`). Only the formatting moves here;
  `add-native-app` decision 37 moves the measuring with the first screen that needs it.
- The other inline `Intl` calls (dates and plain numbers in charts, stats and settings). Hermes supports them.
- The native app's own runtime, its language strategy and the `@formatjs` polyfills (`add-native-app` decision 19).
- New or changed copy.
- `message.ts` and `ago.svelte.ts`: they need the compiled Paraglide runtime or the shared Svelte clock.

## Capabilities

None. This is a move with no change in behaviour.

## Impact

- **Shared package:** new `i18n/` domain with `perLocale`, `relativeTime`, `collator`, `units`, `list` and `count`;
  `./i18n/*` and `#i18n/*` in `package.json`; the test time zone pinned to UTC.
- **Web app:** `apps/web/src/lib/ui/i18n/` keeps `collator.ts` and `units.svelte.ts` as bindings to the reader's locale,
  so their importers do not change. `map/base/map.ts` keeps `formatMetres` as such a binding too. Importers of `relativeTime` change their import line. `ProfileView.svelte`,
  `ProfileHeader.svelte` and `settings/account/delete/+page.svelte` use the new helpers.
- **Entity modules, routes and tables:** import lines only, in feed, guidebook, logbook, membership and moderation. No
  table, query, mutator or schema change.
- **Tooling and docs:** `generate:paraglide`, `machine-translate`, the Vite Paraglide plugin, the web Stryker config,
  `AGENTS.md`, the `add-i18n-keys` skill, `openspec/config.yaml`.
- **Open tabs across the deploy:** not affected. No URL, remote file path, remote export or `manifest.id` changes.
- **Branches in flight:** a branch that adds keys to `messages/*.json` merges through git's rename detection.
