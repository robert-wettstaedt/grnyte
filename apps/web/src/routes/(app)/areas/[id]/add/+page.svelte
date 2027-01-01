<script lang="ts">
  import { page } from '$app/state'
  import { PUBLIC_APPLICATION_NAME } from '$env/static/public'
  import { refusalsWait, reopenCreate, type Reopened } from '$lib/components/feedback/WriteOutcomes/kept'
  import Form from '$lib/components/forms/core/Form.svelte'
  import { randomId } from '$lib/components/forms/core/randomId'
  import { createFormStore } from '$lib/components/forms/core/store.svelte'
  import { noEditPermission } from '$lib/components/forms/seed/gate/gate'
  import { rowNid, rowRef } from '$lib/entities/device/deviceId.svelte'
  import { type AreaFormInput } from '$lib/entities/guidebook/area/model/dto'
  import { areaDetail } from '$lib/entities/guidebook/area/model/resources.svelte'
  import AreaFormFields from '$lib/entities/guidebook/area/write/AreaFormFields.svelte'
  import { createArea } from '$lib/entities/guidebook/area/write/writes'
  import { entityHref } from '$lib/entities/ref/href'
  import { m } from '$lib/paraglide/messages'
  import { getGlobalState } from '$lib/ui/context/global.svelte'
  import { canAddArea } from '@grnyte/shared/entities/guidebook/area/permissions'
  import { createAreaSchema } from '@grnyte/shared/entities/guidebook/area/schema'
  import { checkRegionPermission, REGION_PERMISSION_EDIT } from '@grnyte/shared/entities/membership/region/permissions'

  const store = createFormStore(createAreaSchema)
  // Opened from its refusal notice: the refused create under its own uuid, read in the seed.
  const restoreId = page.url.searchParams.get('restore')
  let reopened: Reopened<AreaFormInput> | undefined
  // One per form: saving again after a refusal, or the queue sending late, makes one area.
  let uuid = randomId()
  const global = getGlobalState()
  const parent = areaDetail(rowNid('areas', () => page.params.id))

  const areaHref = $derived(entityHref('areas', page.params.id!))

  const denied = $derived.by(() => {
    const area = parent.data
    if (area == null || canAddArea(global.userRegions, area)) {
      return undefined
    }
    const view = { href: areaHref, label: m.areas_viewArea() }
    // An editor is refused because the area is the wrong type to hold this, not for permission.
    return checkRegionPermission(global.userRegions, [REGION_PERMISSION_EDIT], area.regionFk)
      ? { description: m.areas_notAnAreaBody(), primaryAction: view, title: m.areas_notAnAreaTitle() }
      : noEditPermission(view)
  })
</script>

<svelte:head>
  <title>{m.areas_addArea()} – {PUBLIC_APPLICATION_NAME}</title>
</svelte:head>

<Form
  cancelTo={areaHref}
  {denied}
  {store}
  submit={async (values) => {
    const created = await createArea({ ...values, uuid })
    await reopened?.requeue()
    return created
  }}
  seed={([parent]) => {
    reopened = reopenCreate(store, restoreId)
    uuid = reopened?.args.uuid ?? uuid
    return { ...reopened?.args, parentFk: rowRef(parent), regionFk: String(parent.regionFk) }
  }}
  submitLabel={m.common_add()}
  title={parent.data == null ? m.areas_addArea() : m.areas_newAreaIn({ name: parent.data.name })}
  waitFor={[{ notFound: m.areas_notFound(), resource: parent, whole: false }, refusalsWait(restoreId)]}
>
  {#snippet fields([parent])}
    <AreaFormFields area={parent} form={store} />
  {/snippet}
</Form>
