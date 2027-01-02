---
paths:
  - 'src/lib/components/forms/**'
  - 'src/lib/entities/**/form/**'
  - 'src/lib/entities/**/write/**'
  - 'src/lib/entities/**/restructure/**'
  - 'src/lib/entities/**/settings/**'
  - 'src/lib/entities/guidebook/merge/**'
  - 'src/lib/entities/guidebook/block/order/**'
  - 'src/lib/entities/guidebook/block/geolocation/**'
  - 'src/lib/entities/guidebook/topo/editor/**'
  - 'src/routes/**/add/**'
  - 'src/routes/**/edit/**'
  - 'src/routes/**/order/**'
  - 'src/routes/**/regions/**'
  - 'src/routes/**/*Form.svelte'
  - 'src/routes/**/*Editor.svelte'
  - 'e2e/form-seeding.spec.ts'
---

# Form seeding and `was`

- Add/edit forms on a parameterised route seed per entity (`/areas/1/blocks/add` and
  `/areas/2/blocks/add` are one route). Wait on rows through `Form`'s (or `FormGate`'s) `waitFor` +
  `seed`; `initial` when nothing to wait for. A form seeding from RELATED rows (tags, first
  ascensionists, a pin) marks the wait `whole: true`: relations arrive after the row, and
  `updateRoute` deletes what the submit omits, so an unloaded list is data loss
  (`routes/[id]/edit`, `e2e/form-seeding.spec.ts`). Outside a gate use `seedOnKeyChange`
  (`$lib/components/forms/seed/seed.svelte.ts`).
- A write that sends more than one field, or one entry of a list, sends `was` (the values it
  replaces, `wasOf` in `@grnyte/shared/forms/was`) and the server writes only what `was` names, refusing a field changed since
  before its first write (`fieldEdit`, `$lib/components/forms/seed/was.ts`). A whole value that cannot be split (an
  order) sends its fingerprint as `was` (`@grnyte/shared/entities/device/fingerprint`, never a count). Capture `was`
  where the loaded value stops being observable: the seed for a form, the FIRST EDIT for the topo
  editor (its stored path text). Computed at submit time it protects nothing.
