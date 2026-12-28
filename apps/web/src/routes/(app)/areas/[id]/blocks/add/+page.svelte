<script lang="ts">
  import { page } from '$app/state'
  import { PUBLIC_APPLICATION_NAME } from '$env/static/public'
  import { refusalsWait, reopenCreate, type Reopened } from '$lib/components/feedback/WriteOutcomes/kept'
  import { randomId } from '$lib/components/forms/core/randomId'
  import { createFormStore } from '$lib/components/forms/core/store.svelte'
  import FormGate from '$lib/components/forms/seed/gate/FormGate.svelte'
  import { noEditPermission, seedKeyOf } from '$lib/components/forms/seed/gate/gate'
  import { rowNid } from '$lib/entities/device/deviceId.svelte'
  import { areaDetail } from '$lib/entities/guidebook/area/model/resources.svelte'
  import BlockForm from '$lib/entities/guidebook/block/form/BlockForm.svelte'
  import type { BlockFormInput } from '$lib/entities/guidebook/block/model/dto'
  import { createBlock } from '$lib/entities/guidebook/block/write/writes'
  import { entityHref } from '$lib/entities/ref/href'
  import { coordsFromParams } from '$lib/map/base/map'
  import { m } from '$lib/paraglide/messages'
  import { getGlobalState } from '$lib/ui/context/global.svelte'
  import { canAddBlock } from '@grnyte/shared/entities/guidebook/area/permissions'
  import { blockActionSchema } from '@grnyte/shared/entities/guidebook/block/schema'
  import { checkRegionPermission, REGION_PERMISSION_EDIT } from '@grnyte/shared/entities/membership/region/permissions'

  const store = createFormStore(blockActionSchema)
  // Opened from its refusal notice: the refused create under its own uuid, read in the seed.
  const restoreId = page.url.searchParams.get('restore')
  let reopened: Reopened<BlockFormInput> | undefined
  // One per form: saving again after a refusal, or the queue sending late, makes one block.
  let uuid = randomId()
  const global = getGlobalState()
  const area = areaDetail(rowNid('areas', () => page.params.id))
  // Location handed over by the quick-create map flow, landing the form pre-located.
  const initialLocation = $derived(coordsFromParams(page.url.searchParams))

  const areaHref = $derived(entityHref('areas', page.params.id!))

  const denied = $derived.by(() => {
    const data = area.data
    if (data == null || canAddBlock(global.userRegions, data)) {
      return undefined
    }
    const view = { href: areaHref, label: m.areas_viewArea() }
    // An editor is refused because the area is the wrong type to hold this, not for permission.
    return checkRegionPermission(global.userRegions, [REGION_PERMISSION_EDIT], data.regionFk)
      ? { description: m.areas_notASectorBody(), primaryAction: view, title: m.areas_notASectorTitle() }
      : noEditPermission(view)
  })
</script>

<svelte:head>
  <title>{m.blocks_addBlock()} – {PUBLIC_APPLICATION_NAME}</title>
</svelte:head>

<!-- The gate sits outside BlockForm, which seeds its pin from the area at mount. -->
<FormGate
  action={{ label: m.common_add() }}
  cancelTo={areaHref}
  {denied}
  seed={() => {
    reopened = reopenCreate(store, restoreId)
    uuid = reopened?.args.uuid ?? uuid
    store.fields.set({ ...reopened?.args })
  }}
  title={m.blocks_addBlock()}
  waitFor={[{ notFound: m.areas_notFound(), resource: area, whole: false }, refusalsWait(restoreId)]}
>
  {#snippet children([area])}
    <!-- `seedKey` and not `{#key}`: BlockForm re-seeds its own pin when the area changes. -->
    <BlockForm
      {area}
      {store}
      submit={async (values) => {
        const created = await createBlock({ ...values, uuid })
        await reopened?.requeue()
        return created
      }}
      {initialLocation}
      cancelTo={areaHref}
      seedKey={seedKeyOf(area)}
      submitLabel={m.common_add()}
      title={m.blocks_addBlock()}
    />
  {/snippet}
</FormGate>
