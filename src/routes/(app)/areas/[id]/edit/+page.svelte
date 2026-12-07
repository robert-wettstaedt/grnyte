<script lang="ts">
  import { page } from '$app/state'
  import { PUBLIC_APPLICATION_NAME } from '$env/static/public'
  import AreaFormFields from '$lib/entities/area/AreaFormFields.svelte'
  import { areaActionSchema, type AreaFormInput } from '$lib/entities/area/dto'
  import { canEditArea } from '$lib/entities/area/permissions'
  import { areaDetail } from '$lib/entities/area/resources.svelte'
  import { updateArea } from '$lib/entities/area/writes'
  import { entityHref } from '$lib/entities/href'
  import Form from '$lib/forms/Form.svelte'
  import { noEditPermission } from '$lib/forms/gate/gate'
  import { serverWait } from '$lib/forms/gate/serverWait.svelte'
  import { createFormStore } from '$lib/forms/store.svelte'
  import { conflictBasis, restoreFields, wasOf } from '$lib/forms/was'
  import { m } from '$lib/paraglide/messages'
  import { dismissRefusal, refusals } from '$lib/state/engine'
  import { getGlobalState } from '$lib/state/global.svelte'

  const store = createFormStore(areaActionSchema)
  const global = getGlobalState()
  const area = areaDetail(() => Number(page.params.id))
  // What the form loaded: a save sends the seeded value of each field it changed (`was`).
  let seeded = { description: '', name: '' }
  const conflicts = conflictBasis()
  // Opened from a refusal notice: the refused edits laid on the device's row, which `was` stays.
  const restoreId = $derived(page.url.searchParams.get('restore'))

  const submit = async (values: AreaFormInput) => {
    const device = area.data?.pending === false && { description: area.data.description, name: area.data.rawName ?? '' }
    const saved = await updateArea(
      values,
      wasOf(conflicts.basis(seeded, device), values, ['description', 'name']),
    ).catch(conflicts.note)
    if (restoreId != null) void dismissRefusal(restoreId)
    return saved
  }

  const areaHref = $derived(entityHref('areas', Number(page.params.id)))

  const wait = serverWait(
    () => area.data,
    'areas',
    () => page.params.id,
  )
  const denied = $derived(
    area.data == null || canEditArea(global.userRegions, area.data)
      ? wait.state({ href: areaHref, label: m.areas_viewArea() })
      : noEditPermission({ href: areaHref, label: m.areas_viewArea() }),
  )
</script>

<svelte:head>
  <title>{m.areas_editArea()} – {PUBLIC_APPLICATION_NAME}</title>
</svelte:head>

<!-- Open from a notice on this same area changes no row, so nothing else would seed it again. -->
{#key restoreId}
  <Form
    cancelTo={areaHref}
    {denied}
    {store}
    {submit}
    seed={([area]) => {
      seeded = { description: area.description, name: area.rawName ?? '' }
      const refused = refusals().find((refusal) => refusal.id === restoreId)
      const writes = refused == null ? [] : (refused.writes ?? [refused.args])
      return {
        ...restoreFields(
          seeded,
          writes.map((args) => JSON.parse(args) as Record<string, unknown>),
          ['description', 'name'],
        ),
        id: area.id.toString(),
        parentFk: area.areas.at(-1)?.id.toString(),
        regionFk: area.regionFk.toString(),
      }
    }}
    submitLabel={m.common_save()}
    title={m.areas_editArea()}
    waitFor={[{ notFound: m.areas_notFound(), resource: area, whole: false }]}
  >
    {#snippet fields([area])}
      <AreaFormFields {area} form={store} />
    {/snippet}
  </Form>
{/key}
