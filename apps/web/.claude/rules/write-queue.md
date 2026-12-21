---
paths:
  - 'src/lib/sync/write/**'
  - 'src/lib/sync/zero/mutators*.ts'
  - 'src/lib/sync/powersync/**'
  - 'src/lib/entities/**/write/**'
  - 'src/lib/entities/**/lifecycle/**'
  - 'src/lib/entities/**/restructure/**'
  - 'src/lib/entities/guidebook/merge/**'
  - 'src/lib/entities/guidebook/block/order/**'
  - 'src/lib/entities/guidebook/block/geolocation/**'
  - 'src/lib/infra/remote/access/**'
---

# The device write queue

A mutator listed in `$lib/sync/powersync/queue/contract/queueable.ts` (it spreads the native app's list,
`packages/shared/src/queue/queueable.ts`) is queued on the device, offline too.

- Its entry writes the optimistic row, and a create carries a device uuid.
- An intent can arrive after its write id expired, so the server must deduplicate on a key in its args: a create on
  its uuid, an edit on its `was` and new values, a delete through `deletedBefore`, a move, merge or reorder on
  whether it is already applied, refusing what changed since its `was`.
- Its name and args stay accepted for as long as a device may hold an intent, not just one release.
