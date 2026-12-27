<script lang="ts">
  import { page } from '$app/state'
  import { PUBLIC_APPLICATION_NAME } from '$env/static/public'
  import Form from '$lib/components/forms/core/Form.svelte'
  import { createFormStore } from '$lib/components/forms/core/store.svelte'
  import { editSession } from '$lib/components/forms/seed/gate/editSession.svelte'
  import { restoreFields } from '$lib/components/forms/seed/was'
  import { rowNid, rowRef } from '$lib/entities/device/deviceId.svelte'
  import type { AreaFormInput } from '$lib/entities/guidebook/area/model/dto'
  import { areaDetail } from '$lib/entities/guidebook/area/model/resources.svelte'
  import AreaFormFields from '$lib/entities/guidebook/area/write/AreaFormFields.svelte'
  import { updateArea } from '$lib/entities/guidebook/area/write/writes'
  import { entityHref } from '$lib/entities/ref/href'
  import { m } from '$lib/paraglide/messages'
  import { getGlobalState } from '$lib/ui/context/global.svelte'
  import { canEditArea } from '@grnyte/shared/entities/guidebook/area/permissions'
  import { areaActionSchema } from '@grnyte/shared/entities/guidebook/area/schema'
  import { wasOf } from '@grnyte/shared/forms/was'

  const store = createFormStore(areaActionSchema)
  const global = getGlobalState()
  const area = areaDetail(rowNid('areas', () => page.params.id))
  const areaHref = $derived(entityHref('areas', page.params.id!))
  const session = editSession<NonNullable<typeof area.data>, { description: string; name: string }>(
    'areas',
    () => area.data,
    (row) => canEditArea(global.userRegions, row),
    () => ({ href: areaHref, label: m.areas_viewArea() }),
    (row) => ({ description: row.description, name: row.rawName ?? '' }),
  )

  const submit = (values: AreaFormInput) =>
    session.save((basis) => updateArea(values, wasOf(basis, values, ['description', 'name'])))
</script>

<svelte:head>
  <title>{m.areas_editArea()} – {PUBLIC_APPLICATION_NAME}</title>
</svelte:head>

<!-- Open from a notice on this same area changes no row, so nothing else would seed it again. -->
{#key session.restoreId}
  <Form
    cancelTo={areaHref}
    denied={session.denied}
    {store}
    {submit}
    seed={([area]) => {
      const seeded = { description: area.description, name: area.rawName ?? '' }
      return {
        ...restoreFields(seeded, session.seed(seeded), ['description', 'name']),
        id: rowRef(area),
        parentFk: area.areas.at(-1)?.id.toString(),
        regionFk: area.regionFk.toString(),
      }
    }}
    submitLabel={m.common_save()}
    title={m.areas_editArea()}
    waitFor={[{ notFound: m.areas_notFound(), resource: area, whole: false }]}
  >
    {#snippet fields([area])}
      <AreaFormFields {area} conflicts={session.conflicts} form={store} />
    {/snippet}
  </Form>
{/key}
