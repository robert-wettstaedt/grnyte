# Design

## Context

See proposal.md for the motivation and specs/guidebook/forecast/spec.md for the behaviour. This document only
covers how.

What shapes the approach:

- CondiCaster's API (https://condicaster.wtf/api-info): Bearer key; `GET /api/v1/crags?lat&lon&radius_km&limit`
  returns CondiCaster crags by distance from the search centre with `crag_id`, `crag_name`, `timezone`, and no
  coordinates; `GET /api/v1/crags/{crag_id}/conditions?date&resolution` returns one crag-local day, `hourly` or
  `daily`; each successful call counts against 50 a day on the free tier; 429 carries `Retry-After`;
  `GET /api/v1/developer/usage` is free. The docs show no sample response.
- The reuse policy (https://condicaster.wtf/data-sources) forbids bulk extraction and redistribution, and asks
  for "Data provided by CondiCaster" on display.
- Coordinates live in `geolocations` (`lat`, `long`, `estimated`, `area_fk`, `block_fk`). A block points at its
  location through `blocks.geolocation_fk`; an area's `geolocations` rows are its parking.
- Writes are mutators posted to `/api/sync/mutate`, each inside a database transaction on a pool of ten
  connections. `ServerMutatorContext.afterCommit` runs after the commit and is awaited before the request
  answers; the device gives up on a write after 15 seconds.
- `asCaller` applies row-level security; `asPrivileged` does not.
- A region's settings are one blob on the synced `regions` row, written only through
  `entities/membership/region/settings/settings.server.ts`.
- Synced tables are single-table queries in `deployment/powersync/sync-config.yaml`, scoped by
  `region_fk IN my_read_regions`.
- Any signed-in person can found a region and becomes its admin.
- Region deletion deletes table by table, and existing foreign keys take no action on delete.
- `GeolocationMeta` (`entities/guidebook/attributes/geolocation/model/GeolocationMeta.svelte`) is the one-line
  location status above the action buttons. `BlockActions` and `RouteActions` always render it; `AreaActions`
  renders it only for a sector. With an `href` it wraps its whole line in a link.
- "Conditions" already names an ascent's temperature and humidity (`entities/logbook/ascent/form/
ConditionsPill.svelte`, `ascents_form_conditionsLabel`). This feature is therefore the "forecast" everywhere.
- The web app's rule for a section that loads late: decide its space before it loads, never insert above
  rendered content or collapse reserved space.

## Goals / Non-Goals

**Goals:**

- The grid, the cell size, the matching rule and every time limit exist on the server only, so they can change
  without any client following.
- No request to CondiCaster while a database transaction is open.
- One module is the only code that can reach CondiCaster, and it is the fixture switch.
- No state is shared between regions, so nothing about one region can be read off another.
- Nothing about an existing synced table, mutator, remote function or URL changes.

**Non-Goals:**

- A queued or background refresh. A refresh happens because a page is open and online, or not at all.
- A generic "weather provider" abstraction. There is one provider.
- Charts. The hourly values are plain rows.
- Sharing a fetched forecast between regions. It would save requests only where two regions overlap, and it
  leaks (see Risks).

## Decisions

### 1. Four tables, all region-scoped: two synced, two server-only

All four are new, in `apps/web/src/lib/infra/db/schema/schema.ts`. Every foreign key to `regions`, `areas` and
`blocks` is declared `onDelete: 'cascade'`, so region deletion and the permanent deletion of an area or block
need no change in `region/lifecycle/delete.server.ts`. The operator scripts that split a region or move an area
(`infra/db/scripts/region/`) do need one: they refuse to run while a table with a `region_fk` is missing from
`HANDLED_TABLES`, and the split runs with triggers off, so no cascade fires there. They list the four tables,
delete the source region's records, links and cells (a record names the CondiCaster crag next to what moved), and
null a split region's usage rows' region by hand. The guidebook import, which repoints every foreign key of a merged
area or block, deletes the merged one's link first. Deleted rows refill on the next page view. The one exception is `forecast_usage`: its `region_fk`
and its `owner_fk` (to `users`) are set to null on delete, so the count outlives its region and never blocks the
deletion of an account.

- `forecast_records`, synced. One row per region, CondiCaster crag, crag-local date and resolution (`hourly` or
  `daily`): the crag's id, name and timezone, the record's `data` as JSON, `fetched_at`, `refresh_after` and
  `fixture`. Unique on (region, crag, date, resolution).
- `forecast_links`, synced. One row per area or block that was requested: `area_fk` or `block_fk`, the
  CondiCaster `crag_id` (null means "no CondiCaster crag here", including "no point could be derived"),
  `recheck_after` and `fixture`. Unique per area and per block.
- `forecast_cells`, server-only. One row per region and grid cell that was looked up: the cell key, the matched
  `crag_id`, name and timezone (null when the lookup returned nothing), `checked_at` (null while a lookup is
  claimed), `recheck_after` and `fixture`. Unique on (region, cell). It never syncs, because the cell key is the one thing a device must not learn.
- `forecast_usage`, server-only. One row per region and UTC day with the number of requests sent to
  CondiCaster and `owner_fk`, the account that owned the region (`regions.created_by`, which a handover rewrites)
  when the row was created, and `retry_after`, the time a 429 named. A handover does not change an existing row.

The synced tables use `createBasicTablePolicies` with insert, update and delete omitted: members who can read
the region may select, and only the server writes. The server-only tables follow `appliedWrites`: RLS enabled,
no policy, absent from the sync config. Both synced tables join the `guidebook` stream as
`SELECT *, id AS nid FROM <table> WHERE region_fk IN my_read_regions`, and both are added to `regionTables` in
`sync/zero/query/permissions.ts`, which `tenancy.test.ts` checks.

A page finds its forecast by reading its link and then the records of that region and `crag_id`. The `crag_id`
on the device is CondiCaster's public id of a public crag whose name the member sees anyway.

Why not records keyed by area: the forecast would be copied into every area, sector and block sharing a
CondiCaster crag. Why not the device computing its cell: the grid math would exist twice and drift, and native
builds follow a server change slowly. Why cells per region and not global: a shared cell table answers faster
for a cell another region already used, and that timing would tell one region where another climbs.

Schema changes and backfill: four `CREATE TABLE`s through the pipeline (`generate:drizzle`, `generate:zql`,
`generate:powersync`, `migrate`), with the two synced tables added to the `powersync` publication in the same
migration, as 0158 does: it names its tables one by one. A merge leaves the source's link where it is
(`FOREIGN_KEYS` in `guidebook/merge/write/repoint.server.ts`): the survivor has its own or gets one. No backfill: the tables start empty and a missing `forecast` settings key reads
as off.

### 2. The region setting is a key in `regions.settings`

`RegionSettings` (`entities/membership/region/settings/settings.ts`) gains `forecast`, a boolean, and
`readRegionSettings`, the one function that reads the stored blob in production, reads anything but `true` as
false. `regionSettingsSchema` and `emptyRegionSettings` go first: only tests and fixtures call them, and they
repeat the reader's defaults, so the new key would have to be written twice. `RegionSettings` becomes a plain
interface and the fixtures use `readRegionSettings({}).settings`. The literals in `unknownRegionSettings()` and
`apps/web/e2e/fixtures.ts` each gain `forecast: false`, and the key gets its entry in the `completeness` map of
`settings.server.ts`, answered by a new `readable` on `StoredSettings`: the blob is an object, so a key can be
merged into it.

A new mutator `regions.setForecast` follows `regions.addTag` for the settings write: client definition
`waitForServer`, server definition calling a handler that runs `assertCanEdit`, `lockRegionSettings`,
`writableKey` and `writeRegionSettings` under `asCaller`. When it writes false, the handler then deletes the
region's rows in `forecast_records`, `forecast_links` and `forecast_cells` through `asPrivileged`, in the same
transaction and after the `assertCanEdit` gate. `forecast_usage` stays, so switching off and on again does not
reset the day's budget; it holds a count and no location. The delete must be privileged because the tables have no delete policy; under `asCaller`
it would remove nothing and report no error.

The client reads the value from `global.userRegions[..].settings`, which every member already syncs.

### 3. One refresh mutator, with the outbound calls after commit

`forecast.refresh({ kind: 'area' | 'block' | 'route', id, detail: boolean })` is a new mutator in the new entity
module. It is not listed in `queueable.ts`, so it is sent at once and never kept for later; the page does not
call it offline. `detail` is in the arguments from the first release so the shape never has to widen.

Inside the transaction it only gates: it loads the stored area, block or route through `requireRow` with the
region read permission, and stops if the region's `forecast` setting is off. It then schedules the rest in
`ctx.afterCommit`, which runs with its own short privileged transactions:

1. Resolve the target: a route becomes its block; a block with a live location of its own stays a block,
   otherwise it becomes its area.
2. If the target has a link whose `recheck_after` is in the future, use its `crag_id` and skip to step 6.
3. Derive the point (decision 4) and its cell (decision 5).
4. Read the region's `forecast_cells` row. If it is missing, or its `recheck_after` has passed, call
   the lookup with the cell centre, `radius_km=10`, `limit=1`, and upsert the cell.
5. Upsert the link for the target with the cell's `crag_id` or null, and `recheck_after` 30 days ahead.
6. If there is a crag, make each needed record fresh (decision 6): today's `hourly`, and with `detail` also
   `daily` for today and the next two days, "today" being the current date in the crag's timezone, UTC when it
   has none.

Each step that writes or calls CondiCaster first re-reads the region's setting with a share lock on the
`regions` row, which serializes with the switch-off's `lockRegionSettings`, so a region switched off in
between gets nothing written and no further request started. The lock is released before the outbound call,
since no transaction stays open across it: a switch-off that commits in that instant cannot stop the one request
already leaving, and its answer is discarded by the next locked re-read.

The mutator's answer carries no data. Because `afterCommit` is awaited, the answer arriving is the signal that
the refresh has ended, which the page uses to end its placeholder (decision 9). The CondiCaster client's time
limit (decision 7) keeps the whole refresh well inside the device's 15 seconds, and the page swallows a failed
refresh without a toast.

Alternative considered: a SvelteKit remote function. It is web-only; the native app posts its writes to
`/api/sync/mutate` and would need its own `/api/app/v1` route for the same thing.

`gates.test.ts` requires each server mutator to name a permission gate: `forecast.refresh` gates on region read
through `requireRow`, `regions.setForecast` on `assertCanEdit`.

### 4. The point

Server-only, in the module's refresh folder, reusing `collectAreaSubtreeIds` from
`entities/guidebook/area/model/area.server.ts` for the descendants of an area:

- Block: its `geolocations` row, if the block is neither deleted nor merged.
- Area or sector: the mean latitude and longitude of the locations of all live blocks in its subtree; if none,
  the mean of its own parking `geolocations`; if none, no point.

`collectAreaSubtreeIds` does not filter deleted areas, so the block query filters `deleted_at` and `merged_into`
on both areas and blocks. Estimated locations count: the grid is far coarser than their error.

### 5. The grid

A cell is `floor(lat * 10)` and `floor(lon * 10)`; its key is those two integers; its centre adds 0.05 degrees
to each. This lives in one small pure function with a test, on the server only. Only the centre is ever passed
to the CondiCaster client.

The lookup returns each crag's distance from the search centre and no coordinates, so "nearest" means nearest to
the cell centre. That is why the pill and the screen show the crag's name and no distance.

### 6. Freshness, the claim and the budget

For each needed (crag, date, resolution) of the region:

1. The region's row has `refresh_after` in the future: nothing to do. This is the server's own check; it does
   not depend on the device having skipped the call.
2. Otherwise claim: one statement sets `refresh_after` to one minute from now on the row where it is not in the
   future (or inserts the row with empty data), and returns whether it changed anything. Only the caller whose
   statement changed the row goes on. The lookup of step 4 in decision 3 is claimed the same way on the cell
   row; a page that finds it claimed waits a few seconds for that answer, as its own match hangs on it.
3. Spend from the budget: one statement increments the region's `forecast_usage` row for the UTC day where it
   is below 20, and returns whether it did. If not, stop. When the region has an owner, the statement also
   requires that the day's rows whose `owner_fk` is the region's current owner, deleted regions included, sum to
   less than 20 times the larger of `MAX_OWNED_REGIONS` and the number of regions that account owns now. That
   owner sum never limits a region below its own 20 for an account that deleted or handed over nothing today; it
   only stops deleting or handing over a region and founding another from buying a fresh budget. A region
   without an owner skips it. An advisory lock on the owner comes first, as two regions sending together would
   each read the sum without the other.
4. Call CondiCaster. On success write `data`, `fetched_at` and `refresh_after`: `fetched_at` plus 6 hours for an hourly record, plus 24 hours for a daily one. On 429,
   503, a time-out, a network error or a response that does not parse, leave `data` and `fetched_at` as they
   were. On 429 with a `Retry-After` that parses, set
   `retry_after` on the region's usage row to that time; step 3 also refuses while it lies in the future, so no
   page of the region asks again before it, also past midnight: a new UTC day renews the count, not that wait.

The claim and the spend are one transaction: a refused spend takes its claim back, so a region without budget
writes nothing to its synced rows.

A row that holds only a claim has no data and is ignored by the device mapper. `refresh_after` and
`recheck_after` are on the synced rows so the page can skip the mutator call while its data is fresh, without
knowing the six hours, the 24 hours or the 30 days. The page calls the mutator when it is online, the region setting is on,
and for the link it resolves to (its own, or the area's it falls back to) either no link is on the device, or
its `recheck_after` has passed, or the needed record is missing, or its `refresh_after` has passed.

The budget counts requests sent, lookups included. It bounds what any one region can spend, whoever owns it.

### 7. The CondiCaster client and fixture mode

One server module in the entity's provider folder exports `lookup(centre)` and `conditions(cragId, date,
resolution)`. It follows `infra/media/videos/bunny/bunny.provider.server.ts` (global `fetch`, a key from env),
with these differences:

- The key and the fixture setting come from `$env/dynamic/private`, as the optional push and sign-in providers
  do, so a deploy without them builds and runs. `CONDICASTER_API_KEY` is the key; `CONDICASTER_FIXTURES=1`
  turns fixture mode on.
- Every call carries `AbortSignal.timeout` of a few seconds.
- With fixtures on, it answers from hand-written fixture objects in the same folder and never calls `fetch`.
  With fixtures off and no key, both functions answer "unavailable".

Responses are parsed with a schema that keeps only the fields the app shows: `crag_id` must be a positive
integer and is the only value that ever enters a request path; a `timezone` that `Intl` does not accept is
dropped; the crag name and the explanation are length-capped strings. The schema module imports nothing from
`$lib` or `$env`, so the hand-run script can load it under `tsx`. The fixtures are typed by that same schema.
The fixture crag is named so that it cannot pass for a real one.

Rows written while fixtures are on carry `fixture = true`. With fixtures off, the refresh treats a fixture cell,
link or record as absent and overwrites it, and the device mapper drops fixture rows unless the build runs in
development. So fixture mode switched on by mistake against a real database cannot leave lasting data.

`scripts/condicaster-shape.ts`, run by hand with the real key, parses one live lookup and one live conditions
response with the schema and reports any field that fails; it never runs in CI.

`deployment/condicaster.ts` holds the production check as a function with its own test, called from
`deployment/check-prod.ts`: it fails when a key is set and `/api/v1/developer/usage` does not answer
200, and warns when no key is set, since a missing key only hides the feature. The check runs on the post-deploy
runner with the secrets that workflow loads, so it cannot see the deployed app's fixture setting; the `fixture`
column is the guard against that. `.github/workflows/post-deploy.yml` loads the key once it is stored.

### 8. Device reads

Reads are synced streams, in `model/resources.svelte.ts` of the new module, modelled on
`entities/logbook/favorite/model/resources.svelte.ts` (`psResource` over `collections()`):

- `forecastFor(kind, id)`: the link of the block, else of its area (for a route: its block first), then the
  records for that region and `crag_id`.
- The mapper turns rows into one DTO: the resolved link, crag name, timezone, the current hour's record, today's
  hourly records, the daily records, a fetch time for the hourly record and one for the daily records, and whether a refresh is due. It drops records whose
  crag-local date is before today, rows with no data and fixture rows outside development.

There is no server read and no remote function.

### 9. The pill and its line

A new `LocationLine.svelte` holds `GeolocationMeta` and `ForecastPill` side by side. `AreaActions`,
`BlockActions` and `RouteActions` render it where they render `GeolocationMeta` today, so they swap one component
for another instead of each gaining the same markup and conditions: all three are already in the fallow health
baseline, which only shrinks. The line takes the location props only where a page has a location status, so an
area that is not a sector shows the pill alone, and the sector check moves out of `AreaActions`' template. The pill
is `GeolocationMeta`'s sibling, not its child, so its link never sits inside the location line's repair link.
`ParkingActions` also renders `GeolocationMeta`; it keeps doing so directly and does not change.

In a region with the forecast on, which the page knows from the synced region settings at the first frame, the
line has a fixed minimum height, so neither a late pill nor a pill that never comes moves the action bar. In a
region with the forecast off the line is as it is today.

`ForecastPill` reads `forecastFor` and owns the refresh call. Its place shows:

- the score on CondiCaster's band colour, as a link to the forecast sub-page, when there is a current-hour
  record;
- a pill-sized placeholder, after the app's usual skeleton delay, while its refresh call is pending and there
  is no current-hour record;
- nothing otherwise: no crag, the refresh ended without data, offline with nothing, or only a past day.

The existing `ConditionsPill.svelte` for an ascent is untouched and shares nothing with it but the shape.

The seven score bands come from CondiCaster's own page (0.0 to 0.9, 1.0 to 1.9, 2.0 to 2.9, 3.0 to 3.7, 3.8 to
4.2, 4.3 to 4.7, 4.8 to 5.0). Their colours are sampled from the live site into theme tokens that work in light
and dark; no CSS, font or image is taken from the site.

### 10. The forecast screen, three thin pages over one component

`ForecastDetail` holds everything the spec lists for the screen. Three page files mount it:

- `(shell)/(explore)/(map)/areas/[id]/forecast/+page.svelte` and `.../blocks/[id]/forecast/+page.svelte`,
  beside the existing area sub-page, so they render in the map sheet on a phone and the side panel on a wide
  screen.
- `routes/[id]/forecast/+page.svelte`, beside `routes/[id]/ascents`, in the route's centred column.

Each calls `forecast.refresh` with `detail: true` when online and due. The hourly strip scrolls sideways. The
update time uses `timeAgo`. The crag name and the explanation render as text nodes, never through `{@html}` or
the Markdown component.

No overlap with another panel: the screen is reached by navigation, `Modal.svelte` closes itself in
`beforeNavigate` on a pathname change, the More menu has a backdrop, and the forecast sub-pages have no action
bar.

### 11. Units

`packages/shared/src/i18n/units.ts` gains `formatWind` (km/h or mph) and `formatRain` (mm or in) beside
`formatCelsius`, with the same `(value, locale, imperial)` shape, and `apps/web/src/lib/ui/i18n/units.svelte.ts`
gains their bound wrappers. Times use `Intl.DateTimeFormat` with the crag's timezone.

### 12. The region screens and the admin hint

`/regions/[regionId]` gains a `SettingLink` row "Forecast" with the value On or Off, linked for admins and
read-only for others, following the name row. `/regions/[regionId]/forecast` is a new page with one switch, the
statement of what is sent and the attribution. The switch is the existing `SettingSwitch`, moved from
`(app)/settings` into `$lib/components/controls`, and shows its tap through `createWanted` like other toggles.

The admin hint is a small card in the page flow under the action bar on area pages. Only its gating follows
`routes/[id]/RegionLive.svelte` (which itself is a dialog): it renders only for an admin of a region with the
forecast off whose device has not dismissed it (`$lib/ui/device/storage`), so its space is known before anything
loads. Dismissing it slides it out with the app's `motion(base)`.

### 13. The ascent prefill

`AscentFormFields.svelte` seeds its fields once on mount from the form store and keeps `temperature` and
`humidity` in component state; its conditions `Disclosure` opens when either is set at mount. The add page
(`routes/[id]/ascents/add/+page.svelte`) already waits for the route, the block and refusals before the fields
mount. The prefill uses both:

- The add page adds one more wait, only when the region's `forecast` setting is on and the form is not a
  reopened refusal (`restore`): a one-time read of the device's own database for the route's current-hour
  record, through the query `forecastFor` uses. It is not the live `psResource`, whose empty answer stays
  `loading` until the stream is confirmed for the session and would hold the form back on a weak connection. The
  one-time read finishes on its first local result, confirmed or not, online or offline. The wait is shaped like
  `refusalsWait` (`components/feedback/WriteOutcomes/kept.ts`): a constant id, never empty, latched once
  finished, so an empty result is not read as "not found" and a later change never remounts the form. The page
  passes the record's temperature and humidity to the fields as a `prefill` prop. The edit page passes nothing.
- A value is used only when it is inside what its picker accepts (`temperatureField`'s range in the member's
  unit, 0 to 100 for humidity), rounded to a whole number, which is what the columns store. A null or
  out-of-range value fills nothing for that field, so the form can always be submitted.
- At mount, with `date` on `today`, each field the seed left empty starts with its prefill value, the disclosure
  starts open because a value is set, and one line under the pickers names the source. Nothing arrives after
  mount, so nothing below the section moves.
- The component remembers which fields still hold their prefill. A field stops counting once the member changes
  it to a different value; `ConditionPicker` has no change callback and writes its bound value on blur, so the
  check compares values. Changing `date` away from `today` clears the fields that still hold prefill, and the
  line; changing it back does not fill them again.
- It calls no mutator. The route page the form is opened from has already asked for the summary. A member who
  opens the form before that first answer has arrived gets no prefill.

No column records the source: a saved value is the member's own entry, as now. The prefill is one prop, one
block in one component and one message key, so it can be removed without touching the rest if the operator
declines the use.

### 14. Test seams

Tests sit at these agreed boundaries and nowhere inside them. A test at another seam needs a new agreement first. The only things replaced by a fake are `fetch` to
CondiCaster and the clock.

| Seam                                                                                           | Catches                                                                                           | Misses                                                         |
| ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| The CondiCaster client, `fetch` stubbed                                                        | headers, what is sent, parsing, 429 and time-outs                                                 | the real response shape, which only the hand-run script checks |
| `forecast.refresh` against a real throwaway Postgres under row-level security, `fetch` stubbed | gate, point, match, freshness, claim, budget, switch-off, and exactly what leaves for CondiCaster | what the device does with the rows                             |
| `regions.setForecast` the same way                                                             | who may switch, what is deleted                                                                   | the screen                                                     |
| The split and move scripts, as `regionScripts.server.test.ts` runs them                        | forecast rows left in the wrong region                                                            |                                                                |
| `forecastFor` on the device                                                                    | fallback, current hour, due, dropped rows                                                         | rendering                                                      |
| Rendered components: pill, line, forecast screen, region row and page, hint, ascent form       | what a member sees and can do                                                                     | the real layout, which the drive in 11.2 checks                |

The grid function is the one internal with a test of its own: its expected values are the literals in the spec.
Point, match, freshness and budget are tested through `forecast.refresh`, not as separate functions, so they can be
reshaped without rewriting tests. Those tests run with fixture mode off and a fake key, because fixture mode never
calls `fetch` and so could not show how many requests leave.

### 15. Cleanup

`/api/tasks/cleanup` gains `sweepForecast`, modelled on the existing `retention.server.ts` sweeps: it deletes
`forecast_records` rows whose date is more than one day before today in UTC, which is safe for every timezone,
and `forecast_usage` rows of earlier days, except one whose `retry_after` is still to come. Links and cells are
not swept; they renew through `recheck_after`.

### 16. Glossary

`CONTEXT.md` gains "forecast" (the third-party climbing forecast shown on guidebook pages, distinct from an
ascent's conditions) and "CondiCaster crag" (CondiCaster's public record; the one place the word "crag" names a
record, and never a grnyte one).

## Risks / Trade-offs

- [The docs show no sample response, so the parser and fixtures are written from a field list] → The parser
  keeps only shown fields and tolerates missing ones as unavailable; the hand-run script checks the real shape
  as soon as a key exists, before release.
- [The allowance is small and shared by every opted-in region] → One request per glance, six-hour reuse of the hourly record and 24-hour reuse of the daily ones inside
  a region enforced on the server, the claim against duplicates, a budget of 20 per region and day, and earlier
  results staying visible. The operator has offered a higher allowance.
- [Anyone can found a region and switch the forecast on] → That region can spend at most its own budget, and
  with no state shared between regions it can learn nothing about another. One account may own several regions, each
  with its own budget, and three budgets exceed the free allowance. Accepted: there is no ceiling across regions.
  Deleting a region and founding another buys nothing, because the owner's rows outlive the region. When the allowance is
  spent CondiCaster answers 429, every region keeps showing what it has, and the day resets at UTC midnight. The
  budget is one constant to lower, and the higher allowance widens the margin.
- [Two regions over the same CondiCaster crag fetch it twice] → Accepted. Sharing would let a region read from a
  record's fetch time, or from how fast a refresh answers, that another region climbs near that crag.
- [A 0.1 degree cell can itself be revealing for a region that is the only rock in an empty stretch] → The
  setting is off by default and its screen states what is sent, so that region's admin can leave it off.
- [The matched CondiCaster crag can be up to about 17 km from the real spot and in different terrain] → The
  crag's name is always shown, and the screen carries the estimate note.
- [Prefilled conditions describe a CondiCaster crag up to about 17 km away, and a saved value shows on the
  ascent and in the feed as the member's own, without attribution] → The section opens and names the source, so
  the member sees and can correct the values; saving them for others to see is part of the written permission, and
  the prefill is one removable group.
- [A displayed third-party score could be read as grnyte's own recommendation; the doctrine is untested] → No
  wording of grnyte's own, the source named on the screen, the estimate note.
- [A bare score in the pill may not satisfy the attribution rule] → Open question below; the pill is built so a
  mark can be added without moving it.
- [After-commit work that fails leaves no trace for the member] → It logs through the existing server logging
  without the cell coordinates, the page keeps what it has, and the next page view retries once the claim
  lapses.
- [A moved block keeps its old match for up to 30 days] → Accepted: within a region a move is rarely far, and
  re-deriving on every call is what would let lookups be forced.
- [Old tabs across the deploy] → They lack the new tables in their bundle and show nothing until reloaded;
  nothing they already do changes.

## Migration Plan

1. Coordinate the migration number with the other open branches before `generate:drizzle`; renumber on merge.
2. Deploy order: the migration first, then the PowerSync sync config, then the app. The app tolerates the tables
   being absent from a device until its next sync.
3. Add `CONDICASTER_API_KEY` to Bitwarden Secrets Manager and seed it to the deploy target before release. With
   the key absent the feature is simply invisible.
4. Before any region is switched on in production: the operator's permission exists in writing, for the display
   and for saving forecast values on ascents, and the
   hand-run script has passed against the live API.
5. Rollback: remove the key. Every refresh then answers "unavailable", rows stop updating, and past dates are
   swept. The tables and the setting can stay.

## Open Questions

- Does a bare score in the pill satisfy CondiCaster's attribution rule, or does the pill need its mark? This is
  the operator's call and needs their logo; it changes one component, not the approach.
- How large is the higher allowance the operator offered? Nothing in the design depends on the number; it only
  informs whether the budget of 20 can rise.
