# Tasks

Test seams (agreed, TDD): tests are written only at these seams, red before green, one slice at a time. A task's
"Verify" names what to observe; the seam says where.

1. Server mutators run as a caller against a real DB (`mutators.server.test.ts` style): tasks 1.2 to 1.7.
2. The uploader, `createUploader` with a fake `send` (`queue.server.test.ts`): tasks 3.1, the drain in 4.7, 6.3.
3. A write in the PowerSync build read back through the entity's resource, never the device tables: tasks 3.4 to
   3.7, 4.1.
4. The real PowerSync stack (`queue.local.server.test.ts`, `POWERSYNC_QUEUE_LOCAL=1`), one test: task 3.8.
5. `refusals()` (`db.svelte.test.ts`): tasks 4.3, 4.4.
6. The form components, observing the args `submit` receives (browser tests): tasks 2.1 to 2.3, 2.6, 4.6, 4.7.
7. The topo editor's public API, what it sends as `was` and `touched`, with a fixture shared with seam 1:
   tasks 2.5, 1.6.
8. `WriteOutcomes`, `EventMeta` and the review line components: tasks 4.2, 4.3, 6.7, 6.8.
9. The PowerSync build's `write()` (`write.powersync.test.ts`): tasks 3.9, 6.3.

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
  - Apply note (6.0): 6.0 removes the value, `gradeName` and these three keys; the form's conflict note names the
    clash.

## 2. Forms send `was` (online path)

- [x] 2.1 Area edit form (`routes/(app)/areas/[id]/edit`) diffs against its seed with `changed()` and sends `was`.
  Verify a browser test that a changed name sends `was: {name}`, an untouched description with the editor's trailing
  newline is not in `was`, and an unchanged form writes nothing.
- [x] 2.2 Block form (`BlockEditor.svelte` / `BlockForm.svelte`) and the move step (`blocks/[id]/move`) send `was`,
  pin included. Verify with their component tests.
  - Apply note (subtraction): `BlockForm.svelte` stops computing and sending `known` (the `blockPinFingerprint`
    import, the `known` state and `store.fields.known.set`): `was` carries the seeded pin. The server keeps its `known`
    branch for tabs from before the release (#1245 retires it).
- [x] 2.3 Route edit (`routes/[id]/edit`, `route/editSeed.ts`) and `TopoEditRouteForm.svelte` send `was` with the
  seeded tags and FAs. Verify with component tests and the existing `e2e/form-seeding.spec.ts` still green.
  - Apply note (subtraction): `route/editSeed.ts` stops computing `known` (`routeListsFingerprint`, its import, the
    "one copy" comment and its share of `editSeed.test.ts`): `was` carries the seeded lists.
  - Apply note (apply): `e2e/form-seeding.spec.ts` asserted the route and block forms' `known`, which `was` replaced;
    those two checks are dropped (the chip, field and pin assertions still cover the re-seed). 12/12 green.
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
- [x] 4.2 `EventMeta.svelte` takes `pending` and shows `queued_notUploaded` in place of the time; the area, block and
  route detail pages pass it. Verify a component test and the route page offline at both viewports.
  - Apply note (drive): route page offline with a queued grade edit shows "Not uploaded yet" at 375 and 1280, and
    "Updated now" within seconds of going online, no reload.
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
  - Apply note (P57): a refused setLocation reopens `/blocks/<id>/edit` and restores through BlockForm's
    `restoredPin`, not the move step (`block/queue.ts`, `queue.edits.server.test.ts`).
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
- [x] 4.8 Topo editor disables the HUD actions and Save while the stage shows `topo_photoOffline` (the overlay is
  already hidden). Verify a stage component test, and in the app offline with an uncached topo.
  - Apply note (drive): offline with block 61's photo uncached the stage shows the photo-offline state and Undo is
    disabled (enabled with the photo cached). Save and Discard render only on a dirty topo, which cannot be dirtied
    without its photo, so their disabled state rests on `TopoEditorHud.svelte.test.ts`.

## 5. Verification sweep

- [x] 5.1 Over the touched paths: `npx prettier --write`, `npx eslint`, `npx vitest run --project server` and
  `--project browser`, `./node_modules/.bin/svelte-check --tsconfig ./tsconfig.json`, `npm run lint:duplication`,
  `npm run lint:unused`, `npm run lint:health`.
  - Apply note: new clones and complexity findings carry reasoned `fallow-ignore-next-line`; both baselines only
    pruned. `lint:unused` still reports one stale suppression in `scripts/powersync/client.ts`, which this change
    does not touch.
- [x] 5.2 Mutation check of the conflict compare and the subject cascade (`npm run test:mutation:server -- --mutate`
  on the save handlers and `queue.ts`); every survivor ruled.
  - Apply note (mutation): area's edit handler is clean. Four survivors were gaps, each now killed by a test shown
    red: a refused edit's follow-up that was the last write queued (`txId <= through`), a climber added beside
    linked ones, two climbers removed at once, and the tag change log of several tags. Ruled equivalent: sorts and
    the `removed.length` guards, the recalc guard, `storedPin`/`geolocationFk` null guards (unreachable once
    `writePin` holds), `txId == null` and `through == null` (the refused write is still in `ps_crud` when marked),
    the self filter on `later` (no hook names its own uuid), half-set `lat`/`long` (the location picker sets both;
    a hand-made half pair reads as no pin, which the sender could do anyway), error message strings, and `return false` vs `true` (only `applied?.()` differs). Out of scope, older
    code: `requireRowForm`'s not-found branch, `gradeName`'s scale fallback, `answerOf`'s timer cleanup,
    `queuedOnDevice`. Left as is: the `ps_crud` shape guard (fires only on a PowerSync upgrade), the day-old drop
    cleanup and `deviceNid`'s spread, none of them conflict compare or cascade.
- [x] 5.3 Drive the PowerSync build at 375x667 and 1280x800: offline grade edit, second edit, pin set, topo lines on a
  cached photo; online again, all applied once; a same-field clash from a second browser shows the named notice and
  Open restores the form; an online conflict saves on the second try.
  - Apply note (drive): at 375 and 1280 the four offline writes applied once each (one `changes` row per field);
    the clash notice and Open restore were driven at 375 here and at both widths in the review loop's drive.
- [x] 5.4 Drive the Zero build once: online route edit and pin change still save.

## 6. Conflict viewer (D8, D9)

Seams as above, plus the review line component at seam 8: 6.0 on seams 1 and 6, 6.1 and 6.2 on seam 1, 6.3 on seams
2, 5 and 9, 6.4 to 6.6 on
seam 6 (6.6's topo part on seam 7), 6.7 on seam 8, 6.8 on seams 5 and 8.

- [x] 6.0 Remove before building. None of it shipped: only this change's code sends `was`, and the keys are on
  neither `main` nor `develop`. Drop the `{value}` param, `storedText` and `gradeName` (`route/save.server.ts`) and
  `stored[clash]` (`area`, `block` `save.server.ts`), and `areas_`, `blocks_`, `routes_fieldChanged` from en and de: a
  field clash answers `queued_fieldChanged`, the notice's own text. The `was`-path `blocks_pinStale`
  (`block/save.server.ts:155`, `block/pin.server.ts:100`) and `topo_linesStale` (`topo/edit.server.ts:296`, today a
  Kit 409) refuse through the callback with `queued_fieldChanged` and field `pin` or `lines`; the `known` path keeps
  both keys for tabs from before this change (#1245). The topo page's stale check (`topos/edit/+page.svelte:470`)
  reads field `lines` too. Verify the seam 1 tests updated to the new message and field, each shown red first; the
  route form test at seam 6 still shows the clash; a grep finds no `areas_`, `blocks_`, `routes_fieldChanged` and no
  `gradeName`.
  - Apply note (apply): seven seam 1 tests red first, then green; the route form test red with the `conflictBasis`
    key check mutated. The `FIELD_CHANGED` set already went here (one key left), and `WriteOutcomes` shows the
    message as is. The topo page's `field === 'lines'` stale check rests on the drive (6.10).
- [x] 6.1 `fieldEdit` collects every clash, and area, block, route and pin conflict refusals carry
  `details.conflicts` (`field`, `by`, `at`) from the newest `changes` row joined to its event (object on the event,
  `actor_fk`, the event's `created_at`), beside `field`. Verify server tests: two clashing fields name their two
  authors; a deleted author gives `by: null`; a field with no logged change gives `at: null`.
  - Apply note (P62): `updateBlockRow` refuses a field clash before it checks the pin, and the pin with no field
    (`blocks_pinStale`); collect the pin clash first so a name and pin clash lists both.
  - Apply note (apply): the read is `lastChanges` (`event/event.server.ts`), the pin logged as `location`;
    `refuseWithField` takes the list as a third argument. Three tests red first (two authors with a deleted one, an
    unlogged change, name and pin together); the five older clash tests now assert `conflicts` too.
- [x] 6.2 Topo saves widen with optional `wasLines`; the editor sends it for `touched` routes; a lines refusal lists
  each touched route whose stored path differs from `wasLines` and the payload, with `by` and `at` from the newest
  `topo` change of that topo that changed that route. Verify `lines.server.test.ts`: a redrawn touched line is named
  with its author; a redraw of an untouched line refuses with no line listed; the editor test asserts `wasLines`.
  - Apply note: a line conflict is `{ field: 'lines', line, by, at }` (`Conflict` gains an optional `line`), so one
    list carries field and line conflicts. The editor keeps the captured lines, not their signatures, so `touchedFor`
    and `wasLinesFor` read one ledger.
- [x] 6.3 Carry `conflicts` to the device: `refuseWithField`, `RefusalDetails`, the `/api/sync/mutate` answer, the
  uploader's `Sender` and `outcomeOf`, a local `write_outcomes.conflicts` column (`localTables.ts`), `watchRefusals`
  into `Refusal`, the PowerSync online path (`answerOf`, `Outcome`, `write.powersync.ts` `queue()`, `writeResult.ts`
  `WriteRejection`), and in the Zero build `write()` and `conflictBasis`. The `FIELD_CHANGED` set and the
  message-key checks in `conflictBasis().note` and `WriteOutcomes.svelte` go: `details.conflicts` is the signal. The
  device keeps `by` as a user id. Verify `queue.server.test.ts` (a refused route send and a refused lines send store
  the conflicts), `write.powersync.test.ts` at seam 9 (a refused queued write throws with them) and
  `db.svelte.test.ts` (`refusals()` returns them).
  - Apply note: the device keeps `conflicts` as JSON text beside `data` and parses it where it is read
    (`parseConflicts`). `conflictBasis().note` takes every listed field; the route form test shows it red without them.
- [x] 6.4 `FieldWrapper` gains `conflict` (note row with `Avatar`, sentence, `nowrap` time; `SegmentedControl` Mine |
  Theirs) and the form state keeps both values per field. Verify a browser test: Theirs shows the device value and
  `submit` leaves the field out of `was`; typing after Theirs sends the typed text as Mine; a null `by`, and an id with
  no user row, read "Someone else"; the caller's own id reads "You"; Theirs is disabled while the row is `pending`.
  Storybook story for the note states.
  - Apply note (P61, P63): not `toAuthor`: it reads a null `by` as "Deleted user" and an id with no user row as a
    name of `''`, which `Avatar` shows as loading forever. Build the `Author` with `id: null` whenever `by` is null or
    has no user row (the neutral avatar), through `displayName.ts` as `toActor` does; the sentence is its own key
    ("Someone else changed this...") since the name sits inside it.
  - Apply note (P50): superseded by 6.0; nothing that shipped reads the value or `gradeName`.
  - Apply note: `createConflicts` (`forms/conflicts.svelte.ts`) replaces `conflictBasis`; `editSession` takes the
    row-to-seed function and builds it. A field on Theirs holds the device value, which the basis also takes, so it
    drops out of `was` with no new arg. `FieldConflict` looks the author up and renders the presentational
    `ConflictNote`, so the story runs no query. Typing is read off the control, not the store (the form's listener
    runs after the wrapper's), so an editor echoing Theirs back stays on Theirs.
- [x] 6.5 Route, area and block forms build their conflict state from a restored refusal (offline wording, strip
  with the count) and from an online clash (editing wording), in place of the `*_fieldChanged` hint. Verify a browser
  test on the route form: grade and name clash, Theirs on the name, only the grade is sent.
  - Apply note: `editSession.seed` adds a restored refusal's conflicts as offline; `ConflictStrip` sits at the top
    of the route, area and block fields. A refusal carrying conflicts sets no field issue (`store.submit`): the note
    and the strip replace the hint. The strip counts the pin too, whose panel is 6.6.
- [x] 6.6 The pin and line conflict panel: one component in BlockForm's location field, both pins drawn, the
  other dashed and tagged; on the topo editor per clashing line. Verify a component test of BlockForm's pin (Theirs
  sends no pin, for a `blocks.update` and a setLocation restore) and the editor API (Theirs keeps the stored line and leaves the
  route out of `touched`).
  - Apply note: the block seed carries `pin`, so `conflicts.basis` gives Mine the device pin as `was`; Theirs
    shows the device pin, which `submitWithPin` then leaves out. The preview frames both pins (`pinFrame`, Web
    Mercator offsets around one center, zoomed out until both fit), the other one an outline with a dashed stroke,
    each tagged. A pin changed after Theirs is Mine again (`typed` compares structurally). On a topo the route card
    of a clashing line carries the note and switch (`editor.pickLine`, `otherLine`); the other version is a dashed
    ghost on the photo, untagged: the card's switch names the side shown.
- [x] 6.7 The review line component (avatar stack, text, Review below) on the area, block and route pages, a topo or
  setLocation refusal on its block's page; the refusals read gains an answered phase and the page body waits for it;
  Edit and Review open the refusal's `reopen`; edit routes and the topo editor seed as a restore when their subject
  has one. Verify a component test (two editors read "Anna and 1 other") and `db.svelte.test.ts` (the answered phase).
  - Apply note (P60): a lines refusal's subject is `topos:<id>`; the block page finds it through the topo's
    `block_fk` (as the topo entry's `describe` does with `blockOf`). The answered phase is added to both engines'
    `refusals()` (`state/engine.ts`), the Zero side answering at once.
  - Apply note: `Subject` gains `page` (the entity page key, set by `describeRow`), so a topo's lines match
    `blocks:<id>` with no second lookup. `refusalsAnswered()` is also true while no account is open. The pages hold
    `QueryState` at loading until it answers; Edit needs no new link, since `editSession` and the topo editor fall
    back to the subject's kept refusal when `?restore` is absent. The line reuses the field note's wording
    ("changed this while you were offline") instead of naming the kind, which German would need per gender.
- [x] 6.8 "Discard my edit": a shared hidden set (notice, review line, restore seeding) and `notifyUndo` with a finite
  duration and an on-close callback telling Undo from any other close; `settle()` on a timeout or the close button. A gone subject offers
  `queued_copy` for a changed name or description. Verify `WriteOutcomes.svelte.test.ts` (Undo shows it again, a
  hidden refusal is not offered) and `db.svelte.test.ts` (settle runs on a timeout and on the close button, never on Undo; a hidden,
  unsettled refusal is still in `write_outcomes`).
  - Apply note: the hidden set lives in `db.svelte.ts` and `refusals()` leaves it out, so the notice, the review
    line and restore seeding need no reads of their own; the Undo cases are tested there with `notifyUndo` faked, and
    `WriteOutcomes.svelte.test.ts` covers Discard replacing Dismiss for an edit and the gone subject. `notifyUndo`
    gains `onClose(undone)` from zag's `unmounted` status (timeout and close button alike). `editedWords` gives the
    edit entries a `text` for Copy.
- [x] 6.9 i18n via `/add-i18n-keys`, en and de, `queued_*`: the strip (count plural), the note per wording and kind
  (field, pin, line), "Someone else", "You", Mine, Theirs, "Discard my edit", the discarded toast, the review line and
  Review, the gone-subject text; reuse `common_undo`. Verify svelte-check, sorted keys, no em-dash.
  - Apply note: one note wording serves field, pin and line ("changed this"), so no per-kind keys.
- [x] 6.10 Drive the PowerSync build at 375x667 and 1280x800, both themes, en and de: a clash from a second browser,
  the notice, Open, a per-field pick and save; a pin and a topo line conflict; Discard then Undo, Discard then a
  reload after the toast; leaving the form, the review line on a cold load (no shift), Edit; an online conflict
  saves with Mine. Once on the Zero build: an online conflict saves with Mine.
  - Apply note (partial drive, 375x667, en, light): Safari (maintainer) and Firefox (admin) on the PowerSync build.
    Driven: an online clash ("admin changed this while you were editing", Theirs swaps the value, Mine saves);
    an offline-queued edit refused late (the notice with Open and Discard, the review line "admin changed this
    while you were offline" with Review, Edit opening the restored conflict form, Mine saving and clearing the
    notice); Discard hiding both at once with the toast, and the edit kept after Undo. The drive found that a
    form opened before an online save's refusal remounted as an offline restore; the kept-refusal lookup is now
    decided once (`keptRefusal`). Safari's automation window reports `document.hidden`, so transitions and
    screenshots there are not evidence.
  - Apply note (rest of the drive, Chrome, two isolated contexts, offline by network emulation): the route clash at
    1280x800, dark, de (notice, review line, Prüfen, Meins/Andere); the cold load shifts nothing below the review
    line (CLS 0.003, all from the action row); Discard, the toast closing, a reload: both stay gone. A pin clash at
    375x667, light, en shows Mine with a labelled Theirs ghost and saves Mine; a topo line clash at 1280x800 shows
    the dashed ghost and the line card's switch, and saves Mine. The drive found two bugs, both fixed. Saving Mine
    crashed the page on the topo editor and on the Zero route form: Skeleton's `SegmentedControl` re-reads `value`
    while tearing down, after the rows behind `view.side` are gone, so `ConflictNote` hands it a `$state` copy.
    jsdom cannot show that read (two tests tried stayed green, so neither was kept); Chrome is the evidence. And the
    Zero build refused to load any edit form: shared code imported `subjectKey` from `$lib/powersync/queue`, which
    `zeroGuard` rejects; `subjectKey` and `SubjectTable` now live in `$lib/entities/subject`. Zero build: an online
    clash saves Mine and the route page renders.
- [x] 6.11 Hand-back checks as 5.1 over the touched paths, and a mutation run on the `conflicts` reads and the
  switch's mapping onto `was`; every survivor ruled.
  - Apply note: no test imports `conflicts.svelte.ts` directly, so Stryker cannot reach it; eleven mutants were
    run by hand over the three edit-page tests. Survivors ruled: `basis` dropping `line == null` is equivalent (a
    form's device has no `lines` key); `pick`'s pending guard is unreachable (Theirs is disabled while pending).
    `other` swapped and `add` keeping duplicates were gaps, closed by the ghost-pin and kept-clash tests. Health:
    the topo page's `save` was split (`saved`, `refusedSave`, `rebaseIfStale`), and its two stale critical
    entries were pruned with `fallow baselines prune`.

## 7. Ascent edits (D10)

Seams as above, plus seam 10: a component rendered with props in a browser test, observing which controls it offers
(`AscentRow`, `MediaGrid`). 7.1 on seam 1, 7.2 and 7.5 on seam 6, 7.3 on seams 3 and 9, 7.4 and 7.7 on seam 10, 7.6
on seam 8.
Each task is one vertical slice: its test written and seen red at its seam, then the code that turns it green.
7.8 to 7.10 are not seams (svelte-check, the drive, the sweep).

- [x] 7.1 `updateAscentSchema` with `was` (`ascent/dto.ts`, and the client def in `ascent/mutators.ts`); `updateAscentRow` refuses clashing fields through
  `refuse`, writes only changed fields, and notifies mentions only when `notes` was written (`save.server.ts`,
  `mutators.server.ts`). Verify: an admin's edit then a stale `was` is refused naming the admin; a non-clashing field
  applies; a late resend answers applied; a grade-only edit notifies no mention.
- [x] 7.2 `ascent/editSeed.ts` (`ascentEditSeed`, `ascentEditWas`, `ascentRestore`); the edit page seeds all seven
  fields into the store and `AscentFormFields` reads the store in edit mode. Verify: changing only the rating sends
  `was` with only `rating`.
  - Apply note: `updateAscent` in `ascent/writes.ts` takes `was`, as `area/writes.ts` `updateArea` does (P80).
- [x] 7.3 The `ascents.update` queue entry (subject, `writeEdit` apply, `text`, describe, reopen), listed in
  `queueable.ts`; `SubjectTable`, `onDevice` and `describeRow` gain `ascents`. Verify: offline it queues, the route's
  list shows the edit with the mark, and the refusal's subject is `ascents:<id>`.
  - Apply note: `text` needs its own reader of `notes`; `editedWords` reads only `name` and `description` (P77).
  - Apply note: `watchQueued` (`db.svelte.ts`) watches `ascents` too, or `queuedSubjects` misses `ascents:<id>` and an
    edit held online reopens as waiting for the server (P78).
- [x] 7.4 `AscentDetail` gains `pending`; `AscentRow` gates Edit and Delete on a device-made row, not `pending`.
  Verify: an edited ascent offers Edit, one logged offline does not.
- [x] 7.5 Conflict form on `/ascents/[id]/edit`: `editSession`, `?restore`, a `FieldAccess` and `typed` effect per
  component-state input, conflicts for temperature and humidity in the disclosure. Verify: a restored grade edit
  shows the refused grade, Theirs sends nothing for it, and a star picked after Theirs counts as Mine.
- [x] 7.6 Review line on `AscentRow` from `keptEdit('ascents:<id>')`; `/routes/[id]/ascents` and `ProfileView` hold
  their rows until `refusalsAnswered()`. Verify at seam 8: it shows with the editor's name and Review opens the restore
  form. The hold is checked in 7.9's drive.
  - Apply note: `ProfileView`'s `logbookPlaced` waits on `refusalsAnswered()` too, or the sections below the logbook
    draw first and the logbook grows above them (P83).
- [x] 7.7 `MediaGrid` turns adding off while offline, with the hint. Verify: offline it offers no add, online it does.
- [x] 7.8 i18n for the ascent subject kind and any other new keys via `/add-i18n-keys`, en and de.
  - Apply note: `kindLabel` fills `{kind}` in `queued_subjectEdit`, so the key is "Ascent on" without `{name}`, and
    `Subject['kind']` gains `'ascent'` (P79).
- [x] 7.9 Drive the PowerSync build at 375x667 and 1280x800, both themes, en and de: an offline notes edit, a second
  offline edit, a clash from an admin in a second browser, Review, Mine | Theirs, Discard with Undo, photos offline,
  and a cold load of `/routes/<id>/ascents` and the climber's profile with a kept refusal: the line draws with the
  rows, never after them.
  - Apply note: the profile lists recent sessions only, so a kept refusal on an older ascent shows no line there; the
    hold itself is the same `refusalsAnswered()` gate the ascents list was driven with.
- [x] 7.10 Hand-back checks as 5.1 over the touched paths, and a mutation run on the ascent `was` compare.
  - Apply note: Stryker cannot reach `save.server.ts` (its tests go through the Zero client, not an import), so four
    hand mutants ran instead; the two that survived (a field always written, a wrong stored value) have tests now.

## Workflow follow-up

- Changed-fields saves on the remaining forms: #1245.
