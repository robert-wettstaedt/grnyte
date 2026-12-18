# Design

## Context

See proposal.md for why. The app already queues edits (#1241), comments, emoji taps and ascent creates
through `$lib/powersync/queue.ts`. Intents sit in the local `mutations` table and are sent one at a time to
`/api/sync/mutate`. Each intent's outcome goes to `write_outcomes` (a persisted local-only table), and `queued_rows`
tracks the rows a queued create made (dropped, refused, sent). Comments already carry most of the pattern this change
extends:

- a device uuid (`reactions.uuid`), synced as the PowerSync row id;
- args that name a row by `number | string`, resolved on the server by `commentWhere` (`reaction/edit.server.ts:17`)
  inside `requireRow`'s load closure;
- `refersTo` / `removes` / `restores` hooks that drop a create+delete pair and refuse dependents;
- a notice that offers the group's text back.

Areas, blocks and routes sync `SELECT *, id AS nid`, so the serial is both the PowerSync id and `nid`
(`sync-config.yaml:50,51,62`). Ascents already sync `uuid AS id, id AS nid` (`sync-config.yaml:81`). PowerSync reads
already join these tables on `nid`. Their creates, deletes and restores are custom mutators that wait for the
server (`area|block|route/mutators.ts`). No native build exists yet (#1147 open), so the PowerSync id can still change.

Reads stay PowerSync live queries. Every write stays a custom
mutator. Remote functions (upload steps, share, report) are unchanged.

## Goals / Non-Goals

**Goals:**

- One queue mechanism for every new queued write: entries in `queueable.ts`, no second queue.
- The server decides every write as it does online. The queue adds no rule the online path does not have.
- A refused create loses no typed work.

**Non-Goals:**

- No soft-delete change, no `ascents.restore`. The actions listed in decision 8 do not accept device ids; they wait
  for the server's copy instead.

## Decisions

### 1. A device uuid on areas, blocks and routes, synced as the row id

Add `uuid uuid not null default gen_random_uuid() unique` to `areas`, `blocks` and `routes`, as `ascents.uuid`
(`schema.ts:1047`). The default backfills existing rows in the migration. The sync config becomes `uuid AS id, id AS
nid` for the three tables, so a row made offline and a row from the server share one id space on the device.

A row made offline gets a negative `nid` from `deviceNid()` (`queue.ts:399`), and its offline children carry that
`nid` in their serial fk columns, as a comment's answer does (`reaction/queue.ts:59-68`). The server's copies replace
them in place by uuid, with real serials. Only the args sent to the server name the row by uuid. PowerSync DTOs gain
`uuid`, so links to a row made offline use it (decision 3).

A uuid is never reused. A hard delete removes the row, so its uuid would otherwise be free, while every region member
holds it through sync and may hold intents naming it for up to 30 days (`syncMutate.server.ts:102`). So:

- a new table `retired_uuids (uuid primary key, kind, row_id, region_fk, created_by, retired_at)`. `region_fk` is not
  a foreign key, since the region delete removes the region in the same transaction. RLS is enabled with no policies
  and every table grant is revoked: no caller reads or writes it;
- an AFTER DELETE row trigger on `areas`, `blocks`, `routes` and `ascents` inserts the deleted row's uuid, kind,
  serial, region and creator. Being a row trigger, it also fires on cascades and on the region delete
  (`region/delete.server.ts:76-95`), whichever handler runs;
- a BEFORE INSERT row trigger on the same four tables refuses a uuid present in `retired_uuids` unless kind, serial
  and region all match the inserted row, with a custom SQLSTATE the handler maps to not found. So a create cannot take
  a retired uuid, and a hard restore (whose snapshot comes from the client) can take back only its own row's uuid;
- an AFTER INSERT row trigger removes the matching `retired_uuids` row once such a restore succeeds;
- the hard-delete snapshot carries `uuid`, and the hard restore writes it back, so the device keeps the row's id;
- the trigger functions are `SECURITY DEFINER` with `search_path = ''` and qualified names
  (stricter than `0115_comment_count_trigger.sql`'s `public, pg_temp`), and EXECUTE is revoked from `PUBLIC, anon, authenticated` (the lesson of
  `0119_revoke_promotion_helpers.sql`). The database enforces both checks itself, whatever handler writes;
- one callable function serves the delete dedupe (decision 5): `retired_uuid_owner(kind text, candidate uuid)`, with
  a fixed list of kinds like `id_was_issued` (`0135_issued_ids.sql`). It returns the retired row's region and creator
  only when `auth.uid()` is a member of that region, otherwise nothing. EXECUTE is revoked from `PUBLIC, anon` and
  granted to `authenticated`.

Alternatives: a device-side map of uuid to serial, which every read would have to join; a negative serial alone,
which other devices cannot resolve; keeping deleted uuids in `applied_writes`, which expires and ties two concerns
together.

### 2. Args name a row by number or device id

`create` args gain an optional `uuid` (tabs from before the deploy send none). Parent fields
(`parentFk`, `areaFk`, `blockFk`) and the target id of `update`, `delete`, `restore`, `ascents.create`'s `routeId`,
`topos.saveLines`' `routeFk` and `favorites.set`'s `entityId` accept a serial or a uuid. Deletes share
`removableIdArgs` (`moderation/dto.ts:56`) with `topos.delete`, which stays as it is: areas, blocks, routes and ascents
each get their own delete args, extending it with the widened `id`. `ascents.delete` names a not-uploaded ascent by
uuid. Each of the four tables (`ascentWhere` included) gets a
`*Where(id)` helper like `commentWhere`, used inside `requireRow`'s load closure (`$lib/remote/require.server`), so the
gate still reads stored data. A uuid with no row is refused with the same not-found refusal the handler already gives
for a row outside the caller's region. Creates insert `onConflictDoNothing` on `uuid`. A conflict answers with the
existing row only when the caller made it under that uuid, as `commentMadeBefore` does. Otherwise it is refused as
not found. `created_at` stays the server's insert time.

### 3. Pages by device id

`entityHref(kind, id)` accepts a uuid. Every `[id]` page the specs use reads its param through one parse helper
(number or uuid) instead of `Number(page.params.id)`:

- `/areas/[id]`, `/blocks/[id]`, `/routes/[id]`;
- their edit pages (`/areas/[id]/edit`, `/blocks/[id]/edit`, `/routes/[id]/edit`), opened by `editEntry.reopen`
  (`subject.ts:36-37`);
- the add-child pages (`/areas/[id]/add`, `/areas/[id]/blocks/add`, `/blocks/[id]/routes/add`) and
  `/routes/[id]/ascents/add`;
- the list pages an entity page links to, `/areas/[id]/routes` and `/routes/[id]/ascents`;
- the shared `(map)/+layout.svelte`, whose open-entity guard, camera target and selected block read the param
  (`:132-134,225,269`).

Children of an offline row carry its negative `nid` in their fk columns, and many links are built from those fks
(delete redirects in `area|block|route/writes.ts`, back links, `RouteActions.svelte`, the ascent pages). So the parse
helper also takes a negative number: it maps a device `nid` to its uuid through `queued_rows`, which records it, and
then behaves as for a uuid. Call sites keep passing the fk.

The parent read in `Form`'s `waitFor` (for example `blockDetail` in `/blocks/[id]/routes/add/+page.svelte:20`) goes
through the same helper, so a device-id parent is found offline. No route folder is renamed and no param matcher is
added. The page reads the row by `id` (the uuid). Once the row has a positive `nid`, it calls
`redirectTo` to the numbered URL (replace, no history entry).

The add forms keep their media fields. A create with photos or videos attached is not queued, as the existing
`sync/offline-writes` requirement "A write with photos attached is not queued" says. Offline, the media field cannot be
used and says photos need a connection.

### 4. Queue entries

New entries in `queueable.ts`: `areas.create|delete|restore`, `blocks.create|delete|restore`,
`routes.create|delete|restore`, `ascents.delete`, `favorites.set`. Each lives in its entity's `queue.ts`, beside the
existing edit entry:

- `apply` writes the optimistic local row (blocks with `order`, routes with `area_ids`), or removes it for a delete.
  `favorites.set` has no client-side row today (its mutator waits for the server; `createWanted` holds the tap), so
  its `apply` inserts or deletes the local `favorites` row itself, as `reactionQueue` does, under an id derived from
  the entity's id (its uuid for a device-made entity), so a re-tap lands on the same row;
- `creates` names the uuid (also added to `ascentQueue`);
- `refersTo` names every uuid the write depends on;
- `removes` / `restores` serve delete and restore, keyed by the row's uuid, also for an uploaded row;
- `subject` / `describe` serve the notice.

`refersTo` returns a list, and `upload()` checks it before the `subject` branch that sends an edit (`queue.ts:223-224`),
so an edit or a topo save that names a refused or dropped row is refused or dropped with it.

An edit of a row made offline is an ordinary `update` that names the uuid and is sent after the create. The server
folds it into the create's event (`FOLD_WINDOW_MS`, `event/event.server.ts:64`).

Topo fingerprints (`topo/fingerprint.ts`, `known` and `was`) key each line by its route's uuid, so a save made before
the route uploaded and one made after hash alike. Intents queued before the deploy carry serial keys: an empty `known`, a
serial-keyed `was` (`topo/dto.ts:65`, `edit.server.ts:288-307`), and serial keys in `wasLines` and `touched`. The
server computes the stored hash both ways, accepts a `was` or `known` that matches either, and resolves `wasLines` and
`touched` keys given as serials or uuids.

### 5. Undo of a delete

A queued delete gets a tried mark when it is first sent, as `sendCreate` sets one for creates.

- **Never tried:** Undo queues the restore. The uploader skips a delete that was never tried and has a later restore
  (`queue.ts:249`, now limited to never-tried deletes), and the restore of a live row answers as standing. Nothing
  changes on the server.
- **Tried, answer pending or lost:** the Undo button spins. The delete is sent again (it applies once by its write id),
  and once its answer arrives Undo continues as below.
- **Answered:** a hard delete's answer carries the snapshot `restore` needs (`block/lifecycle.server.ts:94-113`), uuid
  included. Undo queues `restore` with it. A soft delete's restore needs no snapshot.

The applied answer of a delete is pinned in `write_outcomes` while its toast is open, exempt from the 60 s prune
(`queue.ts:300-303`), and released when the toast closes. Pins are cleared on app start, since no toast survives a
reload. No change to `applied_writes`.

A delete must deduplicate on its args after its write id expired: a delete of an area, block, route or ascent already
soft-deleted, or of a retired uuid, answers as applied, without a snapshot. The dedupe runs after the same region and
permission gate, on the stored row, or on the region and creator `retired_uuid_owner` returns for a retired uuid
(`canDeleteCreatedRow`, `canEditAscent`); a caller who fails it gets the usual not-found, so it reveals nothing. A restore of a live row answers as standing.

### 6. Subtree drop

The existing pair-drop (`removes` over a create never tried) walks `refersTo` transitively. When a delete removes a
row made offline, every queued create that names it, directly or through another dropped create, is dropped with its
dependents, provided none of them was tried. If any one was tried, nothing in the subtree is dropped: all of it is
sent, delete last. The decision is stored in `queued_rows`, as today, so it survives a reload. Undo restores every row
of the subtree.

### 7. A refused group is kept and can be requeued

Today a refused create refuses its dependents into `write_outcomes`. New: the group (the root create and its
dependents' intents, in order) stays in `write_outcomes`, unchanged, under the root's outcome. Open navigates to the
root's add form with its args as the seed (`Form`'s `initial`) and the refusal's field errors. Saving enqueues the root
under the same uuid, then re-enqueues each dependent intent as stored, then clears the group. Discard clears it with
Undo. Copy concatenates the group's text fields.

The server answers the parent cases with typed refusals:

- `areas_parentHoldsBlocks` / `areas_parentHoldsAreas`, from `canAddArea` / `canAddBlock` (`area/permissions.ts:9-21`);
- `areas_parentMerged`, naming `merged_into`;
- not found, for a deleted parent.

For these the reopened form opens without a parent: at `/areas/add` (exists) for an area, and at new parentless
`/blocks/add` and `/routes/add` routes for a block or a route. These show a "Belongs to" row, empty and required,
with the move picker (`GuidebookPicker` / `MovePanel`, "Add to {name}"), and are reached only from a reopened
refusal. The name-taken refusals (`area/save.server.ts:45-52`, block, route) open the parented form with the name field
marked.

### 8. Actions that are not queued

One predicate, `uploaded(row)` (a positive `nid`), gates move, merge, reorder, share, report and the photo and topo
entries on the entity pages and their menus. When it is false they show disabled with `queued_afterUpload`.

### 9. Per-account budget on the write route

`rate-limit.server.ts` skips `/api/sync/mutate`, matched on `request.url` through `requestPath` (`hooks/auth.server.ts`); today it skips no path. In the sync
handler only, the token is verified first, then counted per account (`acct:<id>`, 1000 per 15 minutes, 429 over),
then the session and permissions are loaded. Today `zeroCaller` does verification and the session load in one call
(`sync/server/caller.server.ts:15-23`), and the sync handler is its only caller (`syncMutate.server.ts:27`), so it is
split in place. A token that fails verification, and a verified token whose session has ended, are counted against the client
address, which the route passes in. An over-limit request makes no database query. The queue already holds on 429
without counting a failure.

### 10. Offline bar and upload pill

The status choice in `statusBar.ts` replaces `status_offline` ("Changes won't save") with `status_offlineSaved`, or `status_offlineQueued` with the count of queued
intents outside `READ_STATE`. While queued and not `isInstalled` (`state/device.svelte.ts`), it adds
`status_keepQueued` and an Install action (a new `Status.action` kind) from `pwa/install.svelte.ts`. The upload pill
offers `queued_uploading` through `pillSurface().offer` (a new offer kind) while the drain runs with 3 or more intents,
counting answered against the count at drain start.

The not-uploaded badge, now inline in `Comments.svelte:212-217` and `AscentRow.svelte:147-152`, becomes one
component, reused on area, block and route rows and headers. `EventMeta.svelte` keeps its own row layout.

### 11. Bug fix first: an edit of a refused or dropped row

`queue.ts:224` sends a subject's edit before checking whether its row's create was refused or dropped. Latent today
(no edit names a device row yet), it becomes live with this change. The fix (decision 4's `refersTo` check before the
subject branch) lands first, with its own test.

### 12. New copy

Every key goes in `messages/en.json` and `messages/de.json`.

| Key                                | en                                                                         | de                                                                                             |
| ---------------------------------- | -------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `status_offlineSaved`              | You’re offline. Changes are saved on this device and upload later.         | Du bist offline. Änderungen werden auf dem Gerät gespeichert und später hochgeladen.           |
| `status_offlineQueued` (plural)    | You’re offline. {count} changes are saved on this device.                  | Du bist offline. {count} Änderungen sind auf diesem Gerät gespeichert.                         |
| `status_keepQueued`                | Open grnyte again within a week, or install it, so they aren’t lost.       | Öffne grnyte innerhalb einer Woche wieder oder installiere es, damit sie nicht verloren gehen. |
| `queued_uploading`                 | Uploading {done} of {total} changes                                        | Lädt {done} von {total} Änderungen hoch                                                        |
| `queued_afterUpload`               | Available once it’s uploaded                                               | Verfügbar, sobald es hochgeladen ist                                                           |
| `queued_subjectCreate`             | {kind} {name}: not added                                                   | {kind} {name}: nicht hinzugefügt                                                               |
| `queued_dependents` (plural)       | {count} more changes depend on it and wait with it.                        | {count} weitere Änderungen hängen davon ab und warten mit.                                     |
| `queued_dependentsUpload` (plural) | {count} more changes upload with it.                                       | {count} weitere Änderungen werden mit hochgeladen.                                             |
| `queued_reopenCreate`              | {kind} {name} wasn’t added. Fix what’s marked and save again.              | {kind} {name} wurde nicht hinzugefügt. Korrigiere das Markierte und speichere erneut.          |
| `queued_reopenPick`                | {kind} {name} wasn’t added. {reason} Pick where it belongs and save again. | {kind} {name} wurde nicht hinzugefügt. {reason} Wähle, wohin es gehört, und speichere erneut.  |
| `queued_discardCreate`             | Discard                                                                    | Verwerfen                                                                                      |
| `queued_discardedCreate`           | Discarded                                                                  | Verworfen                                                                                      |
| `areas_parentHoldsBlocks`          | {name} now holds blocks, so it can’t hold areas.                           | {name} enthält jetzt Blöcke und kann deshalb keine Gebiete enthalten.                          |
| `areas_parentHoldsAreas`           | {name} now holds areas, so it can’t hold blocks.                           | {name} enthält jetzt Gebiete und kann deshalb keine Blöcke enthalten.                          |
| `areas_parentMerged`               | {name} was merged into {into}.                                             | {name} wurde mit {into} zusammengeführt.                                                       |
| `form_belongsTo`                   | Belongs to                                                                 | Gehört zu                                                                                      |
| `form_pickParent`                  | Pick where it belongs                                                      | Wähle, wohin es gehört                                                                         |
| `common_change`                    | Change                                                                     | Ändern                                                                                         |
| `moves_addTo`                      | Add to {name}                                                              | Zu {name} hinzufügen                                                                           |

## Risks / Trade-offs

- [Old PowerSync tabs hold a local database keyed by the serial] → the sync config change makes PowerSync rebuild the
  three tables. Queued intents from before name serials, which still resolve. Check a reload with a queued edit on
  the local stack.
- [A big offline session freezes reads until the queue drains] → the upload pill shows progress. A native media queue,
  when built, must never sit in the PowerSync queue.
- [Safari drops a tab's storage after 7 days unused] → the install warning. `navigator.storage.persist()` is already
  requested.
- [Requeued dependents hit a changed server state] → each is decided by the server on its own, and a second refusal
  forms a new group.
- [The in-memory per-account budget is per server instance] → same as the IP limiter today. Acceptable for a
  protection against a runaway client.
- [Widened args are frozen while a device may hold them] → listed in `queueable.contract.json`, with the build note on
  each mutator.
- [`retired_uuids` grows forever] → only hard deletes add to it, and those happen within 15 minutes of a create.

## Migration Plan

1. Migration: add `uuid` to the three tables with a default (backfills), unique index, and the `retired_uuids` table with its triggers and `retired_uuid_owner`.
   Deploy the server with widened args first: it accepts both shapes.
2. Deploy the PowerSync sync config with `uuid AS id, id AS nid` for the three tables.
3. Deploy the app with the queue entries.

Rollback: the app can drop the queue entries (writes wait for the server again). Intents already queued stay
accepted, because the server keeps the widened args. The sync config can go back to `id AS nid` only while no app
build reads the uuid as id. The column and table stay.
