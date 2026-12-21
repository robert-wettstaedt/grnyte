# Tasks

Work in vertical slices: one test at a seam of design 14, seen red for the stated reason, then the least code that
passes it, then the next. Never all tests of a group first. Expected values are literals from the spec or worked by
hand, never recomputed the way the code does. Each group names its first red test. Tasks whose check is a generator
run or a drive (2.1, 2.3, 7.2, 7.3, 8.3, group 11) have none.

What is removed first: `regionSettingsSchema` and `emptyRegionSettings`, which only tests use and which repeat the
reader's defaults (4.0), and the sector check with the bare `GeolocationMeta` in the three Actions components,
replaced by one shared line (6.4, 6.5).

The change is reviewed in three parts, each over the commits since the previous one: the server (5.9), the UI
(9.4) and a closing loop (Workflow follow-up). `issues:gate` fails while later groups are open, so for 5.9 and 9.4
its "open task" lines are ignored for the checkpoint itself and later tasks; any other FAIL line still stops the
loop. `lint:unused` may name server exports the UI does not use yet: list them at 5.9, none may be left at 11.1.
Work goes on from one checkpoint to the next without a stop, unless a finding needs a decision.

No test, script or local run calls CondiCaster: fixture mode is on everywhere but production.

## 1. CondiCaster client and fixtures

The only code that can reach CondiCaster, and the fixture switch (design 7). Nothing else in the change calls
`fetch` for it.

First red test: a hourly record with nulls parses with those fields unavailable.

- [x] 1.1 Create the response schema and DTO types for lookup, hourly and daily records in `apps/web/src/lib/entities/guidebook/attributes/forecast/provider/` (create), keeping only the fields the app shows and reading a missing field as unavailable. Verify a unit test: a full record and a record with nulls parse; a record without `crag_id`, with a non-integer or negative `crag_id` is rejected; an invalid timezone is dropped; an over-long name or explanation is cut.
  - Apply note: the schema module must import nothing from `$lib` or `$env`, because `scripts/condicaster-shape.ts` loads it under `tsx` (#P19).
  - Apply note: the docs do not name the keys inside `explanation`; `reason` is assumed, and the shape script names the real ones if it is wrong.
  - Apply note: `crag_id` is the only third-party value that enters a request path; encode it there as well (#P14).
- [x] 1.2 Create hand-written fixtures typed by that schema in the same folder (create): one lookup answer with an obviously fake crag name, one empty lookup answer, one hourly day, three daily records. Verify the fixtures parse with the schema in a test, and that no recorded CondiCaster response is in the diff.
- [x] 1.3 Create the client `lookup(centre)` and `conditions(cragId, date, resolution)` (create), reading `CONDICASTER_API_KEY` and `CONDICASTER_FIXTURES` from `$env/dynamic/private`, with `AbortSignal.timeout` on every call. Verify server tests with `fetch` stubbed: fixture mode never calls `fetch`; no key and no fixtures answers unavailable without calling `fetch`; a 200 sends the Bearer header and the given centre only; 429 answers unavailable and reports `Retry-After`; 503, a time-out and a network error answer unavailable.
- [x] 1.4 Declare both variables in `apps/web/.env.example`, `deployment/SECRETS.md`, `.github/workflows/ci.yml`, `ci/local.sh` and `apps/web/stryker/server.sh` (modify), with fixtures on in CI, the local stack and the throwaway stack. Verify `ci/local.sh test` on the client's test file passes with no outbound request.
- [x] 1.5 Create `scripts/condicaster-shape.ts` (create): run by hand with the real key, it parses one live lookup and one live hourly and daily response with the schema and prints each field that fails. Verify it exits non-zero with a clear message when the key is absent; the live run stays open until a key exists (see Workflow follow-up).
- [x] 1.6 Create `deployment/condicaster.ts` with its test `deployment/condicaster.test.ts` (create): a check function that fails when a key is set and `/api/v1/developer/usage` does not answer 200, and warns when no key is set. Verify the root `repo` vitest project covers a 200, a non-200 and a missing key.
- [x] 1.7 Call that function from `deployment/check-prod.ts` (modify). Verify `npm run check:prod` prints the CondiCaster line and its exit code follows the function's result.
  - Apply note: the check sees only what `.github/workflows/post-deploy.yml` loads, so it warns until the key is added there (see Workflow follow-up).

## 2. Schema and sync

Four tables through the schema pipeline (design 1). Use a throwaway Postgres, never the shared dev database.

First red test: a member of another region reads no record row, against a table that does not exist yet.

- [x] 2.1 Coordinate the next migration number with the open branches, then add `forecast_records`, `forecast_links`, `forecast_cells` and `forecast_usage` to `apps/web/src/lib/infra/db/schema/schema.ts` (modify): every foreign key to `regions`, `areas` and `blocks` with `onDelete: 'cascade'`, except `forecast_usage`, whose `region_fk` and `owner_fk` (to `users`) are set to null on delete; the two synced tables with select-only policies; the two server-only tables with RLS on and no policy. Verify `npm run generate:drizzle -w @grnyte/web` writes one migration holding only the four tables, then append the `powersync` publication block of 0158 for the two synced ones.
  - Apply note: `createBasicTablePolicies` emits insert, update and delete policies unless they are omitted; pass the omit list (#P12).
- [x] 2.2 Add both synced tables to the `guidebook` stream in `deployment/powersync/sync-config.yaml` (modify) and pin their predicates in `apps/web/src/lib/sync/powersync/streams/streams.server.test.ts` (modify). Verify the streams test passes and fails when a predicate loses its region clause.
- [x] 2.3 Add both synced tables to `regionTables` in `apps/web/src/lib/sync/zero/query/permissions.ts` (modify), then run `generate:zql` and `generate:powersync` (modify generated files). Verify `tenancy.test.ts` passes, `packages/shared/src/powersync/schema.ts` holds the two synced tables and neither server-only one, and both typechecks pass.
  - Apply note: `forecast_cells` and `forecast_usage` carry `region_fk` too and go into the tenancy test's `OMITTED` list.
- [x] 2.4 Apply the migration on a throwaway database with `ci/local.sh up`. Verify server tests: a member of another region cannot select a region's record or link rows; no role but the server can insert, update or delete them; deleting a region, and permanently deleting an area and a block, succeeds with forecast rows present and removes them. Verify also that the usage row of a deleted region stays with a null region, and that deleting an account succeeds with a usage row of today that names it.
- [x] 2.5 Teach the region scripts the four tables (modify `regionMove.ts`, `splitRegion.ts` and `moveArea.ts` under `apps/web/src/lib/infra/db/scripts/region/`): add them to `HANDLED_TABLES`, delete the source region's records, links and cells on a move and on a split, and null its usage rows' region by hand, since the split runs with triggers off. Verify `regionScripts.server.test.ts` with forecast rows present: preflight reports no failure, a move leaves no record, link or cell in the old region, a split leaves no record, link or cell behind and keeps the usage count.

## 3. Units

First red test: 25.4 mm reads as 1 inch for an imperial reader.

- [x] 3.1 Add `formatWind` and `formatRain` to `packages/shared/src/i18n/units.ts` (modify) beside `formatCelsius`. Verify `units.test.ts` covers metric and imperial output in `en` and `de`.
- [x] 3.2 Add their bound wrappers to `apps/web/src/lib/ui/i18n/units.svelte.ts` (modify). Verify the browser test shows the wrapper following a change of the unit preference.

## 4. Region setting

The `forecast` key and its mutator (design 2).

First red test: an admin's `regions.setForecast` turns the setting on and it reads back on.

- [x] 4.0 Remove `regionSettingsSchema` and `emptyRegionSettings` from `apps/web/src/lib/entities/membership/region/settings/settings.ts` (modify): make `RegionSettings` an interface, take `MapLayer` from `storedMapLayerSchema`, use `readRegionSettings({}).settings` in the region `fixture.ts`, `.storybook/regions.ts` and the tests that called them. Verify each behaviour of the removed `regionSettingsSchema` tests is covered by a `readRegionSettings` test before deleting them, and that the settings tests and typecheck pass with no other behaviour changed.
- [x] 4.1 Add `forecast` to `RegionSettings`, `StoredSettings` and `readRegionSettings` in the same file, and to the `completeness` map in `settings.server.ts` (modify). Verify tests: a blob without the key reads as off, a mistyped value reads as off, and the other keys survive a write of this one.
  - Apply note: the whole value is one boolean, so writing it back can lose nothing: its completeness is false only when the blob itself is unreadable.
  - Apply note: the parsed type requires the key: add `forecast: false` to the literal in `unknownRegionSettings()` and to `ALT_SETTINGS` and the `insertRegion` call in `apps/web/e2e/fixtures.ts`, and to the settings literals in `tagVocabulary.test.ts` and `mapper.test.ts` of the region module (#P21, #P24, #P38).
- [x] 4.2 Add the handler that sets the key under `asCaller` and, when switching off, deletes the region's rows in `forecast_records`, `forecast_links` and `forecast_cells` under `asPrivileged` after the `assertCanEdit` gate, in the same transaction (create, in the region's `settings/` folder). Verify server tests that go through the mutator as an admin under row-level security, not through a privileged handle: switching off leaves no record, link or cell of that region, keeps its usage row so the day's budget is not reset, and keeps other regions' rows; a member without the admin role is refused and nothing changes.
- [x] 4.3 Add `regions.setForecast` to the region's `mutators.ts`, `mutators.server.ts` and `writes.ts`, and its DTO schema (modify). Verify `gates.test.ts` passes with the mutator named against its gate and fails if the gate call is removed.

## 5. Refresh on the server

Point, grid, match, freshness and budget (design 3 to 6). All tests run against a real database with fixture mode off, a fake key and `fetch` stubbed (design 14).

Order: 5.1, then the thinnest end-to-end slice of 5.6 (gate, a located block, one hourly record stored), then 5.2 to
5.5 as slices driven through that mutator, then the rest of 5.6. The behaviour each task's Verify names is asserted
through `forecast.refresh`: by the requests that reach `fetch` and by what a member can then read, not by reading
the server-only tables.

First red test: the point 46.5712, 9.4478 gives the centre 46.55, 9.45; then a member's refresh of a located block makes one stored hourly record readable.

- [x] 5.1 Create the grid function (cell key and centre) in `apps/web/src/lib/entities/guidebook/attributes/forecast/refresh/` (create). Verify a unit test: 46.5712, 9.4478 gives centre 46.55, 9.45; negative coordinates and a value on a cell edge land in the expected cell.
- [x] 5.2 Create the point derivation for a block and for an area (create), reusing `collectAreaSubtreeIds`. Verify server tests for each scenario of the spec's point requirement, including a deleted block, a merged block and an estimated location.
- [x] 5.3 Create the budget step (create): one statement that increments the region's `forecast_usage` row for the UTC day below 20 and, when the region has an owner, only while the day's rows whose owner is the region's current owner sum to less than 20 times the larger of `MAX_OWNED_REGIONS` and the regions the account owns now; a new row takes `regions.created_by` as its owner. Verify server tests: the twentieth request passes and the twenty-first does not; another region is unaffected, also one of the same owner; an owner of five regions with three spent still sends in the fourth; an owner who spent three budgets, deleted a region and founded another gets nothing sent, and the same after handing one over; a handed-over region with budget left still sends under its new owner; a region without an owner sends; a handover leaves today's row with the earlier owner; two increments started together count twice, never once.
- [x] 5.4 Create the match step (create): reuse a link whose `recheck_after` is in the future; otherwise derive the point, read the region's cell, claim and look up a missing cell or one older than 30 days, upsert the cell and the link with `recheck_after`. Verify server tests: two areas of a region in one cell cause one lookup; a second region over the same cell makes its own lookup; an empty answer is stored and not asked again before 30 days; an area with no point gets a link with no crag and no lookup; a moved block keeps its match inside 30 days and is re-derived after; a spent budget sends no lookup.
- [x] 5.5 Create the freshness step with the claim (create): own fresh row, otherwise claim, spend from the budget, fetch, write. Verify server tests: a second call within six hours for an hourly record, and within 24 hours for a daily one, fetches nothing even when the device asks; two calls started together fetch once; a 429 leaves the earlier data and fetch time untouched and holds off until `Retry-After`; another region's fresh row is never read or copied; a spent budget fetches nothing; with fixtures off a fixture row is treated as absent and overwritten.
- [x] 5.6 Create `forecast.refresh` in the module's `write/` folder (`mutators.ts`, `mutators.server.ts`, `writes.ts`) and add it to both aggregations under `apps/web/src/lib/sync/zero/` (create and modify): gate through `requireRow` on region read, stop when the region setting is off, run steps 5.4 and 5.5 in `afterCommit`, summary or detail by the `detail` argument. Verify server tests: a non-member is refused; a region with the forecast off causes no client call; summary fetches one record and detail four; the client is never called before the transaction has committed; a region switched off between the gate and the after-commit work gets nothing written and nothing sent. Verify `gates.test.ts` passes and the mutator is absent from `queueable.ts`.
  - Apply note: re-read the region setting inside each writing transaction and before each client call, not once, with a share lock on the `regions` row so it serializes with a switch-off (#P13). The lock is released before the call; the test commits the switch-off before a re-read, never between a re-read and its call (#P35).
  - Apply note: log failures without the cell centre or the lookup URL. A database error names its parameters, the cell key among them, and `drainAfterCommit` prints it raw, so the refresh catches its own.
  - Apply note: an operator can move the area to another region while a refresh runs. The locked re-read before each write also checks that the target is still in the region the refresh was accepted for, and stops if not.
- [x] 5.7 Add `sweepForecast` and call it from `apps/web/src/routes/api/tasks/cleanup/+server.ts` (create and modify). Verify the cleanup test: records dated two days ago and usage rows of earlier days are deleted, yesterday's and today's records stay, and the count is in the answer.
  - Apply note: the cleanup test counts whole tables, so it runs in `server-serial` (`SERIAL_TESTS`). It also closed other tests' reports when it ran beside them.
- [x] 5.8 Run `npm run test:mutation:server -w @grnyte/web -- --mutate` over the grid, point, budget, match and freshness files. Verify the survivor list is read and each survivor is killed or explained.
  - Apply note: Stryker's sandbox could not find `tsconfig.base.json` since the monorepo move; `tempDirName` in `stryker/config.mjs` puts it at the root.
- [x] 5.9 Review checkpoint 1, server: run `/review-loop develop +security -drive` over the commits of groups 1 to 5. If their hand-written diff is over about 1,500 lines, review groups 1 to 4 before group 5 starts and group 5 here. Verify the loop ends clean and its fixes are squashed into the commits they fix.

## 6. Device reads and the pill

First red test: yesterday's hourly record yields no current-hour value.

- [x] 6.1 Create `dto.ts`, `mapper.ts` and `resources.svelte.ts` in the module's `model/` folder (create): `forecastFor(kind, id)` with the block-then-area fallback, the current hour's record, whether a refresh is due, and the dropping of past dates, empty rows and fixture rows outside development. Verify browser tests: a block without a link uses its area's; a route uses its block's; yesterday's hourly record yields nothing; the current hour is picked in the crag's timezone, and in UTC when it has none; "due" follows the resolved link's `recheck_after` and the record's `refresh_after`.
  - Apply note: "no link" is judged on the link the page resolves to, so a block without a location does not refresh on every visit (#P23).
- [x] 6.2 Sample the seven score band colours from CondiCaster's site and add them as theme tokens (modify the theme), light and dark. Verify each band's text on its colour meets contrast in both themes in a Storybook story.
- [x] 6.3 Create `ForecastPill.svelte` in the module's `pill/` folder with its story (create): it calls `forecast.refresh` for the summary when online, the region is on and a refresh is due, and shows the score on its band colour as a link, a pill-sized placeholder while its call is pending with nothing to show, or nothing. Verify browser tests: no call offline, with the region off, or while nothing is due; one call otherwise; the placeholder ends when the call settles without data; a failed call shows no toast; the accessible name says it is a CondiCaster score.
  - As built: the story is on `ScorePill.svelte`, the part that draws the score, since stories cannot run device queries; `ForecastPill` is covered by the browser tests.
- [x] 6.4 Create `LocationLine.svelte` (create): `GeolocationMeta` and the pill as siblings on one line, location props optional, with a fixed minimum height when the region's forecast is on; use it in `BlockActions` and `RouteActions` in place of `GeolocationMeta` (modify). Verify browser tests on the line: the pill is not inside the location line's link; the line's height is the same with and without a pill in a region with the forecast on; with it off it renders exactly what `GeolocationMeta` renders.
  - Apply note: `GeolocationMeta` carries its own bottom margin and slide; check that the pill lines up beside it and that `ParkingActions`, its fourth user, looks unchanged.
- [x] 6.5 Use `LocationLine` in `AreaActions` for every area type (modify), passing location props for a sector only, and remove the `{#if}` around `GeolocationMeta`. Verify browser tests: an area of type area shows the pill alone and no location warning; a sector shows both; `npm run lint:health` names none of the three Actions components.

## 7. Forecast screen

First red test: a null humidity shows as unavailable, not 0.

- [x] 7.1 Create `ForecastDetail.svelte` in the module's `detail/` folder with its story (create): crag name, current score, sunrise and sunset, day cards, today by the hour, explanation, the fetch time of the hourly record and that of the day cards, attribution link and estimate note. Verify browser tests: an unavailable value never shows as zero; imperial units change temperature, wind and rain; hours and "today" follow the crag's timezone; no word label accompanies a score; a crag name and an explanation containing HTML and Markdown show as literal text.
- [x] 7.2 Create `areas/[id]/forecast/+page.svelte` and `blocks/[id]/forecast/+page.svelte` in the `(map)` group (create), each mounting the detail and requesting detail when online and due. Verify by driving that Back returns to the area or block page.
- [x] 7.3 Create `routes/[id]/forecast/+page.svelte` (create) the same way. Verify by driving that Back returns to the route page and neither the block page nor the map appears.

## 8. Region screens and the admin hint

First red test: a member who is not an admin sees On or Off without a link.

- [x] 8.1 Move `SettingSwitch` from `apps/web/src/routes/(app)/settings/` into `apps/web/src/lib/components/controls/` with its story and update its imports (modify). Verify the settings page tests pass unchanged.
- [x] 8.2 Add the "Forecast" row to `apps/web/src/routes/(app)/regions/[regionId]/+page.svelte` (modify): On or Off for every member, linked for admins only. Verify a browser test for both roles.
- [x] 8.3 Create `apps/web/src/routes/(app)/regions/[regionId]/forecast/+page.svelte` (create): the switch through `createWanted`, the statement of what is sent, the attribution. Verify by driving as an admin that switching on shows the pill on an area page, and switching off removes it after a sync.
- [x] 8.4 Create the admin hint card and mount it on the area page (create and modify), gated like `RegionLive.svelte` on role, the region setting and a device flag. Verify browser tests: shown to an admin of a region with the forecast off; hidden once dismissed on the device; never shown to other members or in a region with the forecast on.
  - Apply note: dismissal slides the card out with `motion(base)`, per the web app's transition rule.

## 9. Ascent prefill

One prop, one block in one component and one message key, so it can be left out if the operator declines (design 13).

First red test: a new ascent dated today with 8.4 degrees and 62 percent opens on 8 and 62.

- [x] 9.1 Add an optional `prefill` prop to `apps/web/src/lib/entities/logbook/ascent/form/AscentFormFields.svelte` and use it (modify): with the date on today, start each field the seed left empty with its in-range, rounded prefill value, show the source line, and clear fields that still hold prefill when the date leaves today. Verify browser tests that pass the prop directly, for each scenario of the spec's prefill requirement that concerns the fields, including minus 12 degrees left empty with the form still submittable, a value kept after the member changed it, tabbing through a field not counting as a change, and no prop meaning no change at all.
- [x] 9.2 Make the add page `apps/web/src/routes/(app)/routes/[id]/ascents/add/+page.svelte` read the route's current-hour record once from the device's database behind a wait shaped like `refusalsWait`, only when the region's forecast is on and the form is not a reopened refusal, and pass its temperature and humidity as `prefill` (modify). Verify browser tests: the fields mount with the prop when the record is on the device; online with the stream not yet confirmed and no record, the form mounts without waiting for the sync; with the forecast off or a `restore` no read is made; an empty result is not shown as not found; no mutator is called.
- [x] 9.3 Add the prefilled state to the ascent form's story (modify, or create beside it if none exists). Verify it renders the open section with the source line in both themes.
- [x] 9.4 Review checkpoint 2, UI: do 10.1 first, so the screens are driven with their real copy in both languages, then run `/review-loop <last commit of checkpoint 1>` over the commits since, with the code and drive reviewers. Verify the loop ends clean and its fixes are squashed into the commits they fix.

## 10. Copy

- [x] 10.1 Add the `forecast_*` keys to `packages/shared/messages/en.json` and `de.json` (modify), sorted, one prefix, no em-dashes, and replace every literal string from groups 6 to 9. Verify the message tests pass, no user-facing literal is left in the new components, and no new key uses the word "conditions".
- [ ] 10.2 Add "forecast" and "CondiCaster crag" to `CONTEXT.md` (modify), each distinguished from an ascent's conditions and from the prose word "crag". Verify the two entries read correctly beside the existing sector entry.
- [ ] 10.3 Add the passage on the rounded position to `legal/privacy/privacy.en.html` and `privacy.de.html` (modify). Verify both render at `/legal/privacy` and name CondiCaster.
- [ ] 10.4 Add the entry on the forecast to `help/faq/faq.en.html` and `faq.de.html` (modify). Verify both render at `/help/faq`.

## 11. Verification sweep

- [ ] 11.1 Over the touched paths: `npx prettier --write`, `npx eslint`, the shared tests, the web `browser` and `server` projects, the root `repo` project, both typechecks, `npm run lint:unused`, `lint:duplication`, `lint:health`. Verify all clean and no generated file changed.
- [ ] 11.2 Drive the running app on a throwaway stack with fixtures on, at 375x667 and 1280x800, as an admin and as a member: switch on, see the placeholder turn into the pill on a plain area, a sector, a block and a route page without reloading and without the action bar moving, open each forecast screen, log an ascent and see its conditions filled in, go offline and reopen, switch off. Verify every scenario of the spec that names a screen, and at 1280x800 that the forecast screen and the More menu are never visible together.

## Workflow follow-up

- Once the operator has issued a key: run `scripts/condicaster-shape.ts` against the live API, correct the schema and fixtures to the real shape, store the key in Bitwarden Secrets Manager, and add it to the secrets `.github/workflows/post-deploy.yml` loads.
- Before any region is switched on in production: hold the operator's permission in writing, for the display and for saving forecast values on ascents (without the second, drop group 9), and ask whether a bare score in the pill satisfies the attribution rule.
- Open the native app follow-up issue for the forecast pill and screen.
- Once every task is ticked: run `npm run issues:gate -- condicaster-integration`, which must pass in full, then review checkpoint 3 with `/review-loop <last commit of checkpoint 2> +security`: groups 10 and 11 in full, whether the privacy text matches what the code sends, and in older code only where the UI meets the server.
- Open the pull request once checkpoint 3 is clean, and archive the change.
