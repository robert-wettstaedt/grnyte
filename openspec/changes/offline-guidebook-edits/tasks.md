# Tasks

Test seams (agreed, TDD): tests are written only at these seams, red before green, one slice at a time. A task's
"Verify" names what to observe; the seam says where.

1. Server mutators run as a caller against a real DB (`mutators.server.test.ts` style): tasks 1.2 to 1.7.
2. The uploader, `createUploader` with a fake `send` (`queue.server.test.ts`): tasks 3.1, 3.9, the drain in 4.7.
3. A write in the PowerSync build read back through the entity's resource, never the device tables: tasks 3.4 to
   3.7, 4.1.
4. The real PowerSync stack (`queue.local.server.test.ts`, `POWERSYNC_QUEUE_LOCAL=1`), one test: task 3.8.
5. `refusals()` (`db.svelte.test.ts`): tasks 4.3, 4.4.
6. The form components, observing the args `submit` receives (browser tests): tasks 2.1 to 2.3, 2.6, 4.6, 4.7.
7. The topo editor's public API, what it sends as `was` and `touched`, with a fixture shared with seam 1:
   tasks 2.5, 1.6.
8. `WriteOutcomes` and `EventMeta` components: tasks 4.2, 4.3.

Not seams: mapper and DTO tests (seams 3 and 7 observe their output), `fingerprint` unit tests (the shared fixture
is the evidence), the `changed()` move (existing event tests and svelte-check), i18n (svelte-check), the topo
offline gate of 4.8 (the drive). The drive in 5.3 checks the whole, not a seam.

## 1. Changed-fields saves on the server (D1, D2)

- [x] 1.1 Move `changed()` from `event/event.server.ts` to `src/lib/entities/event/changed.ts`, unchanged; repoint
  its importers (`event.server.ts`, `src/lib/db/scripts/guidebook/guidebookPlan.ts`). Verify the existing event tests
  stay green and svelte-check passes.
- [x] 1.2 `areas.update` gains `was` as a `z.strictObject` of its editable fields (`area/dto.ts`, `area/save.server.ts`):
  after the gate, writes only named fields compared with `changed()`, `stored = now` skips, else refuses with
  `areas_fieldChanged`. Verify with `area/*.server.test.ts` cases: different field survives, same field refused and
  nothing written, resend applies once, no `was` behaves as today, a `was` naming `id`, `parentFk` or an unknown key
  is refused at parse with nothing written.
- [x] 1.3 Same for `routes.update` scalars (`route/dto.ts`, `route/save.server.ts`): `recalcUserGradeAndRating` only
  when grade or rating was written; `notifyMentions` and the history event from the written fields only. Verify the
  cases of 1.2 (forged `blockId` refused) plus a grade-only edit carrying a stale description notifies nobody.
- [x] 1.4 `routes.update` lists with `was`: tags (through `allowedTags` first) and first ascensionists as add/remove
  against the stored list, `known` ignored when `was` is present. Verify with tests: concurrent "slab" and "crimpy"
  both stay; removing a tag already gone does nothing; a forged tag is dropped; FA by new name inserts once on resend.
- [x] 1.5 `blocks.update` and `blocks.setLocation` with `was` (`block/dto.ts`, `block/save.server.ts`,
  `block/pin.server.ts`): scalars as 1.2 (forged `areaId` refused), pin compared whole by `blockPinFingerprint`'s
  quantisation for update and on lat/long only for setLocation, `blocks_pinStale` on clash, stored pin equal to new
  answers applied. Verify with block server tests incl. "someone else moved the pin".
- [x] 1.6 `topos.saveLines` gains `was`, a fingerprint of drawn route ids, stored `path` text and top types over the
  `visible()` set (`topo/fingerprint.ts` through `$lib/forms/fingerprint.ts`), and an optional `touched` (route ids,
  carried and validated, not used by the write), and answers applied when stored path text equals the payload
  (`topo/edit.server.ts`). Verify `lines.server.test.ts` cases: same save twice applies once; a line redrawn
  meanwhile refuses; no `was` keeps the `known` check; a stored path that is not in `serializePoints` form still
  matches the editor's fingerprint (shared fixture with 2.5).
- [x] 1.7 Every case above creates at most one history event per applied edit (`createUpdateEvent`). Verify by
  asserting the event count in the resend tests of 1.2 to 1.6.
- [x] 1.8 i18n: `areas_fieldChanged`, `blocks_fieldChanged`, `routes_fieldChanged` naming the field and the stored
  value (a grade in the reader's scale), field labels reused from the forms, in `messages/en.json` and
  `messages/de.json` via `/add-i18n-keys`. Verify with `./node_modules/.bin/svelte-check --tsconfig ./tsconfig.json`
  and that de has no em-dash.
  - Apply note (apply): the refusal names its field by `details.field`, so the form shows it under that field's own
    label; `FormHint` resolves params as plain strings and cannot translate a label passed as one. A grade is named
    in the caller's scale on the server (`gradeName` in `route/save.server.ts`). The queued refusal notice names its
    fields in 4.x.

## 2. Forms send `was` (online path)

- [x] 2.1 Area edit form (`routes/(app)/areas/[id]/edit`) diffs against its seed with `changed()` and sends `was`.
  Verify a browser test that a changed name sends `was: {name}`, an untouched description with the editor's trailing
  newline is not in `was`, and an unchanged form writes nothing.
- [x] 2.2 Block form (`BlockEditor.svelte` / `BlockForm.svelte`) and the move step (`blocks/[id]/move`) send `was`,
  pin included. Verify with their component tests.
  - Apply note (subtraction): `BlockForm.svelte` stops computing and sending `known` (the `blockPinFingerprint`
    import, the `known` state and `store.fields.known.set`): `was` carries the seeded pin. The server keeps its `known`
    branch for tabs from before the release (#1245 retires it).
- [ ] 2.3 Route edit (`routes/[id]/edit`, `route/editSeed.ts`) and `TopoEditRouteForm.svelte` send `was` with the
  seeded tags and FAs. Verify with component tests and the existing `e2e/form-seeding.spec.ts` still green.
  - Apply note (subtraction): `route/editSeed.ts` stops computing `known` (`routeListsFingerprint`, its import, the
    "one copy" comment and its share of `editSeed.test.ts`): `was` carries the seeded lists.
- [x] 2.4 `TopoLine` gains the stored `path` (`topo/dto.ts`, `topo/mapper.ts`, both engines' topo resources). Verify
  through seams 3 and 7, and `parity.test.ts` stays green.
- [x] 2.5 Topo editor keeps that `path` in its first-edit basis and sends `was` from it over the `visible()` set,
  never its re-serialised points, plus `touched`; after a save it rebases `was` on the sent text
  (`topo/editor.svelte.ts`, `blocks/[id]/topos/edit/+page.svelte`). Verify `editor.svelte.test.ts` with the shared
  fixture of 1.6, and that `touched` names exactly the upserted and erased routes.
  - Apply note (P36, major, round 4): a route is in `touched` only when its editor `signature()` form (top type plus
    serialised, normalised points) differs from the first-edit capture, or its line was erased; never by comparing
    sent text with stored `path` (the editor rewrites non-canonical and legacy pixel paths on every save). Add a
    non-canonical untouched line to the fixture and assert it is not in `touched`.
  - Apply note (subtraction): one basis, not two. `#basis` hashes the new `was` (route ids, path text, top type, a
    superset of the route-id `known`): change `basisOf` and the rebase after a save in `topo/editor.svelte.ts`, and
    `saveTopoLines` in `topos/edit/+page.svelte` sends `was` in place of `known`.
- [x] 2.6 A field conflict keeps the typed values, shows the message, and rebases `was` for those fields onto the
  device's row once it is not `pending`, so a second save replaces it. Verify a browser test on the route form:
  conflict shown, second save applies.
  - Apply note (P39): the topo editor's online way out is the same: after a lines conflict it rebases `known` and
    `was` on the device's lines once the topo is not `pending`, keeping the drawn doc, so a second save replaces.
  - Apply note (apply): `conflictBasis` (`forms/was.ts`) on the area, block, route and topo route forms, and
    `TopoEditor.rebase` on the topo page. No `pending` column exists yet: 4.1 passes `undefined` as the device copy
    while the row is `pending` (route, area, block pages) and the topo page skips `rebase` for a pending topo.

## 3. Queue entries (D3, D4)

- [x] 3.1 Add `subject(args)` to `QueueEntry` in `$lib/powersync/queue.ts`, checked before the early `deliver` of an
  intent that names no device row: a subject marked refused refuses later intents unsent under that root; a server
  refusal of an intent with a subject marks it. Verify in `queue.server.test.ts`: second edit of route A refused
  unsent under one root, edit of block B still sent, an ascent on route A still sent, the comment cascade tests
  unchanged.
- [x] 3.2 Rules text: the dedupe rule in AGENTS.md and the comment in `queueable.ts` (an edit entry dedupes on its
  `was` and new values), AGENTS.md's "topo omits paths" line and the `topo/fingerprint.ts` comment (the second, path
  fingerprint of D2), and CONTEXT.md **intent** and **refusal** (the subject chain as a second exception). Verify by
  reading them against design D1, D2 and D4.
  - Apply note: the main `sync/offline-writes` requirements "A write the server refused SHALL NOT hold back the
    writes after it" and "Writes that depend on a refused create are refused with it" gain the same-entity exception
    in this change's delta.
- [x] 3.3 Local `pending` column on `areas`, `blocks`, `routes`, `topos` in `scripts/generate-powersync-schema.ts`,
  then `npm run generate:powersync`. Verify the generated schema diff shows only the four columns and
  `src/lib/powersync/parity.test.ts` stays green.
- [x] 3.4 `area/queue.ts`: `apply` writes name/description and `pending`, `reopen` to `/areas/<id>/edit`. List it in
  `queueable.ts`. Verify with a queue test that the device row shows the edit and `pending = 1`.
- [x] 3.5 `route/queue.ts`: scalars, `routes_to_tags` and `routes_to_first_ascensionists` by the D1 diff, device rows
  for new FA and link rows with ids that cannot collide. Verify with a queue test incl. a new FA name.
- [x] 3.6 `block/queue.ts` for `blocks.update` and `blocks.setLocation` (block columns, `pending`, `geolocations`, a
  first pin with a device id). Verify with a queue test that the map's pin source reads the new position.
- [x] 3.7 `topo/queue.ts` for `topos.saveLines` (`topo_routes` upserts with device ids and erases, the topo's
  `pending`), subject `topos:<id>`, `reopen` to `/blocks/<id>/topos/edit?topo=<id>`. Verify with a queue test of an upsert and an erase.
- [x] 3.8 A refused edit's optimistic values give way to the server's once the queue drains. Verify in
  `src/lib/powersync/queue.local.server.test.ts` (`POWERSYNC_QUEUE_LOCAL=1`, running sync service): refuse a route
  edit and read the stored grade and `pending` cleared after sync.
- [x] 3.9 `write.powersync.test.ts`: the five mutators queue offline, `routes.move` still throws `offlineRejection`.

## 4. Showing it (D5, D6, D7)

- [x] 4.1 `pending` in the area, block and route detail DTOs and mappers (as `ascent/mapper.ts` does). Verify through
  seam 3 (the resource read shows `pending`).
  - Apply note (apply): the route is read through `ROUTES_BY_ID_SQL`, `toRouteRow` and `toRouteDetail` on a real device
    file; area and block detail resources run on TanStack collections, which no server test builds, so their identical
    mapper line is checked by the drive (5.x). The 3.4 to 3.7 tests read the device tables, the map pin through
    `MAP_SQL`. The 2.6 guard is wired on the route, area and block forms; the topo page's waits for 4.7.
- [ ] 4.2 `EventMeta.svelte` takes `pending` and shows `queued_notUploaded` in place of the time; the area, block and
  route detail pages pass it. Verify a component test and the route page offline at both viewports.
- [x] 4.3 `describe(args, db)` on `QueueEntry`, carried by `watchRefusals` (`db.svelte.ts`) into `Refusal`;
  `WriteOutcomes.svelte` names the subject. Implement for the new entries and for ascents and comments. Verify
  `WriteOutcomes.svelte.test.ts` and `db.svelte.test.ts` cases with and without the subject on the device.
- [x] 4.4 `watchRefusals` sets `args` to the newest write of a group whose entry has a subject, keeping the root's
  `id`; `WriteOutcomes` joins `restore=` with `&` when the href has a query. Verify `db.svelte.test.ts`: two refused
  edits of one route, Open restores the second, Dismiss after a restore clears the group; and a topo href keeps
  `?topo=`.
- [x] 4.5 i18n for the subject line ("Route Kante: edit not saved" and siblings per kind, reusing `common_area`,
  `common_block`, `common_route` and `areaTypeLabel`) in en and de via `/add-i18n-keys`. Verify keys sorted, both
  locales, no em-dash.
- [x] 4.6 Edit forms, the move step's pin picker and the topo editor, on `?restore=<id>`, start from the device's
  current row and lay on it only what the refused group changed (union of `was` keys, list adds and removes, pin,
  lines of the routes in its saves' `touched`); `was` is the device row; dismiss on save, as the ascent form does. Verify a
  browser test per form with the spec's "A restored edit keeps the other member's changes": the other member's name
  fix stays in the form and the save changes only the grade; a grade-only edit restored over a device tag list sends
  no tag removal; a topo restore keeps a line another member redrew on a route outside `touched`.
  - Apply note (P37): the union runs over every refused write of the group (`write_outcomes` by `cause`), not only
    the newest one in `Refusal.args`: an offline topo editor recaptures after each save, so a later save's `touched`
    leaves out the earlier save's routes. Test two refused topo saves on different routes.
  - Apply note: the topo page restores once both the refusal and the topos are loaded; the route, area and block forms
    read the refusal when they seed, which a notice opens after the refusal list is loaded. The topo page itself is
    covered through the editor API (`restore`) and the drive.
- [x] 4.7 While online, a form or the topo editor that opens on a `pending` row (route, block, area, topo) with no
  queued intent of its subject shows `queued_waiting` and offers no save; an open form is not switched; offline the
  gate lapses. i18n key in en and de via `/add-i18n-keys`. Verify a browser test that the form waits after the drain
  until the server's copy arrives, a `pending` row with a queued edit stays editable, and the topo editor waits after a
  refused lines save; offline after a refused upload, an edit of another field applies and one of the refused field is refused under its own notice.
  - Apply note (P38): `queued_rows` is emptied only when an upload pass completes; a held answer (no answer, 401,
    429, a 5xx under the cap) throws before the cleanup, and a later edit of that entity is then refused unsent under
    the old root. Both are safe. Read D4's "by then" as "once a pass completes"; the test drains the pass before going
    offline.
  - Apply note: the gate is `serverWait` (`forms/gate/serverWait.svelte.ts`) over the engine's `awaitsServer(subject)`,
    shown through each form's `denied` state (the topo route form disables the modal's Save). Browser-tested on the route
    form (waits; a queued edit stays editable) and `awaitsServer` in `db.svelte.test`; the switch to the form once the
    server's copy arrives, the latch on an open form and the topo page's wait are checked by the drive.
- [ ] 4.8 Topo editor disables the HUD actions and Save while the stage shows `topo_photoOffline` (the overlay is
  already hidden). Verify a stage component test, and in the app offline with an uncached topo.

## 5. Verification sweep

- [x] 5.1 Over the touched paths: `npx prettier --write`, `npx eslint`, `npx vitest run --project server` and
  `--project browser`, `./node_modules/.bin/svelte-check --tsconfig ./tsconfig.json`, `npm run lint:duplication`,
  `npm run lint:unused`, `npm run lint:health`.
  - Apply note: new clones and complexity findings carry reasoned `fallow-ignore-next-line`; both baselines only
    pruned. `lint:unused` still reports one stale suppression in `scripts/powersync/client.ts`, which this change
    does not touch.
- [ ] 5.2 Mutation check of the conflict compare and the subject cascade (`npm run test:mutation:server -- --mutate`
  on the save handlers and `queue.ts`); every survivor ruled.
- [ ] 5.3 Drive the PowerSync build at 375x667 and 1280x800: offline grade edit, second edit, pin set, topo lines on a
  cached photo; online again, all applied once; a same-field clash from a second browser shows the named notice and
  Open restores the form; an online conflict saves on the second try.
- [ ] 5.4 Drive the Zero build once: online route edit and pin change still save.

## Workflow follow-up

- Changed-fields saves on the remaining forms: #1245.
