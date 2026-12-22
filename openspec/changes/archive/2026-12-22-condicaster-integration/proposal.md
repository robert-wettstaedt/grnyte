# Proposal

## Why

A member deciding whether to go climbing, or how to structure a session once at the rock, has no weather-based
conditions in grnyte and has to look them up elsewhere. CondiCaster (https://condicaster.wtf) publishes a
climbing-conditions forecast, the CondiScore, for public climbing spots, and its operator has agreed to grnyte
showing it. This change shows the forecast of the nearest public CondiCaster crag on grnyte's own pages without
revealing where a region's areas are.

In this change "CondiCaster crag" always means CondiCaster's public record, identified by its `crag_id`. It is
never a grnyte area, sector or block. The feature is called the "forecast", because "conditions" already names
the temperature and humidity a member records on an ascent.

## What Changes

- **Region opt-in.** A region admin switches the forecast on per region. It is off by default. Every member sees
  the state on the region screen; only an admin can change it. The screen says exactly what is sent.
- **A coarse position is all that leaves.** For an opted-in region the server rounds a point to a grid of 0.1
  degrees and sends only the grid cell's centre to CondiCaster's lookup. No exact location and no personal data
  is sent. The device sends only an area, block or route id to grnyte's server.
- **A summary pill on area, sector, block and route pages.** It sits on the one-line location status above the
  action buttons and shows the CondiScore for the current hour in CondiCaster's score colour.
- **A forecast screen one press away.** It shows the matched CondiCaster crag's name, the current score with
  sunrise and sunset, day cards for today and the next two days, today by the hour (score, temperature,
  humidity, rain, wind), CondiCaster's explanation when the API returns one, the time of the last update, the
  attribution "Data provided by CondiCaster" and the note that the values are estimates. It has three
  addresses: under an area, under a block and under a route.
- **Requests on demand.** The pill costs one CondiCaster request (today's hourly record). The three daily
  records load only when someone opens the forecast screen. The hourly record is kept six hours, the daily records 24 hours, and results are shared by every
  member of the region. Nothing is shared between regions, and each region has a daily request budget.
- **Offline.** Forecasts sync to every member of the region once anyone has requested them, so the pill and
  today's hourly values are readable without a connection.
- **Units.** Temperature, wind and rain follow the member's unit setting.
- **No allowance spent in development.** Tests, the local stack, the throwaway stack and CI answer from
  hand-written fixtures behind an explicit setting.
- **Discovery.** An admin of a region where the forecast is off sees one dismissible hint on area pages. The
  privacy notice and the FAQ each gain a passage.

Nothing in this change is client-breaking. No existing URL, remote function export, mutator, synced table or
`manifest.id` changes. Tabs that stay open across the deploy keep working; they show no pill until reloaded,
because their bundle does not know the new tables.

- **An ascent's conditions filled in from the forecast.** A new ascent dated today starts with the forecast's
  temperature and humidity for the current hour, shown open and marked as coming from CondiCaster, for the member
  to keep, change or clear. Saved values show on the ascent like any others, so this needs the operator's
  permission in writing and can be left out without touching the rest.

## Non-goals

- A prefill when editing an ascent or for an ascent dated before today, and a stored marker of where an ascent's
  conditions came from.
- The native app screen. This change covers the PWA and the server; the native app gets its own issue.
- Hourly values for days after today, and the forecast on the map.
- CondiCaster's own charts (the forecast screen draws today by the hour itself), its weather icons and its word
  labels for a score.
- Any wording of grnyte's own about the score, such as a recommendation to go or not.
- A local copy of CondiCaster's crag list, and any sweep of its lookup over a grid.
- Fetching forecasts for an area nobody has opened.
- Private crags on CondiCaster's side.
- A notification or an announcement screen for the feature.
- Committing any recorded CondiCaster response to the repository.

## Capabilities

### New Capabilities

- `guidebook/forecast`: the third-party climbing forecast for a region's areas, blocks and routes: the region
  opt-in, what leaves grnyte, how a page is matched to a CondiCaster crag, the pill and the forecast screen,
  the prefill of a new ascent's conditions, freshness, the request budget, offline reading, and the fixture mode that keeps development off the live
  service.

### Modified Capabilities

None. No existing capability's requirements change. `map/region-layers` covers the `mapLayers` key of the
region settings and is untouched; the new settings key is specified in `guidebook/forecast`.

## Impact

**Entity modules**

- New `apps/web/src/lib/entities/guidebook/attributes/forecast/`: model (dto, mapper, device resources), write (the
  refresh mutator and its server side), the CondiCaster client with its fixtures, the refresh logic (point,
  grid cell, match, freshness), the pill and the forecast component.
- `apps/web/src/lib/entities/membership/region/`: a `forecast` key in the region settings, a mutator that
  sets it, and the deletion of a region's forecast rows when it is switched off.
- `apps/web/src/lib/infra/db/scripts/region/`: the split and move scripts handle the four new tables.
- `apps/web/src/lib/entities/logbook/ascent/form/AscentFormFields.svelte` and the add page
  `routes/[id]/ascents/add/+page.svelte`: a new ascent dated today starts with
  the forecast's temperature and humidity for the current hour.
- `packages/shared/src/i18n/units.ts` and `apps/web/src/lib/ui/i18n/units.svelte.ts`: wind and rain formats.
- A new `LocationLine` component above the action buttons holds the location status (`GeolocationMeta`, unchanged)
  and the pill; `AreaActions`, `BlockActions` and `RouteActions` use it, on every area type.
- `CONTEXT.md`: the terms "forecast" and "CondiCaster crag".

**Routes**

- New: `/areas/[id]/forecast`, `/blocks/[id]/forecast`, `/routes/[id]/forecast`,
  `/regions/[regionId]/forecast`.
- Changed in place: the area, block and route detail pages (the pill), `/regions/[regionId]` (one settings
  row), the area page (the admin hint), `/api/tasks/cleanup` (one more sweep).
- Text: `legal/privacy/privacy.{en,de}.html`, `help/faq/faq.{en,de}.html`.

**Tables**

- New synced, region-scoped: `forecast_records`, `forecast_links`.
- New server-only, region-scoped: `forecast_cells`, `forecast_usage`.
- `regions.settings` gains the `forecast` key. No column is added to an existing table.
- `deployment/powersync/sync-config.yaml` gains the two synced tables; the generated PowerSync and ZQL schemas
  follow.

**Outside the app**

- A new outbound dependency on CondiCaster's HTTP API, with a Bearer key issued by its operator.
- New secrets and settings: the API key (Bitwarden Secrets Manager, pulled by `npm run secrets:pull`) and the
  fixture setting. `deployment/SECRETS.md`, `.env.example`, the CI workflow, `ci/local.sh` and the mutation
  test harness learn both. `npm run check:prod` asserts the key answers.
- The free allowance is 50 successful requests per UTC day; the operator has offered more.
- The operator's display permission must exist in writing before release, and whether a bare score in the pill
  satisfies the attribution rule is the operator's call.
- Messages: new `forecast_*` keys in `packages/shared/messages/en.json` and `de.json`.
