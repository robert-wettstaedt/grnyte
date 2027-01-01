<script lang="ts">
  import { page } from '$app/state'
  import { PUBLIC_APPLICATION_NAME } from '$env/static/public'
  import { refusalsWait, reopenCreate, type Reopened } from '$lib/components/feedback/WriteOutcomes/kept'
  import Form from '$lib/components/forms/core/Form.svelte'
  import { randomId } from '$lib/components/forms/core/randomId'
  import { createFormStore } from '$lib/components/forms/core/store.svelte'
  import { readyWait } from '$lib/components/forms/seed/gate/gate'
  import { rowNid } from '$lib/entities/device/deviceId.svelte'
  import { forecastOff, readCurrentHour } from '$lib/entities/guidebook/attributes/forecast/model/resources.svelte'
  import type { ForecastHour } from '$lib/entities/guidebook/attributes/forecast/provider/schema'
  import { blockDetail } from '$lib/entities/guidebook/block/model/resources.svelte'
  import { finalizeMediaUploads, type MediaUpload } from '$lib/entities/guidebook/file/upload/upload-manager.svelte'
  import { routeDetail } from '$lib/entities/guidebook/route/model/resources.svelte'
  import AscentFormFields from '$lib/entities/logbook/ascent/form/AscentFormFields.svelte'
  import { type AscentFormInput } from '$lib/entities/logbook/ascent/model/dto'
  import { createAscent } from '$lib/entities/logbook/ascent/write/writes'
  import { entityHref } from '$lib/entities/ref/href'
  import { m } from '$lib/paraglide/messages'
  import { getGlobalState } from '$lib/ui/context/global.svelte'
  import { canLogAscent } from '@grnyte/shared/entities/logbook/ascent/permissions'
  import { ascentActionSchema } from '@grnyte/shared/entities/logbook/ascent/schema'

  const global = getGlobalState()
  const store = createFormStore(ascentActionSchema)
  const route = routeDetail(rowNid('routes', () => page.params.id))
  // The block frames the form's breadcrumb. `-1` while the route loads is the idiom.
  const block = blockDetail(() => route.data?.blockFk ?? -1)

  let uploads = $state<MediaUpload[]>([])

  // Opened from its refusal notice: the refused create under its own uuid, read in the seed.
  const restoreId = $derived(page.url.searchParams.get('restore'))
  let reopened: Reopened<AscentFormInput> | undefined

  // The route's running forecast hour, read once for each route: arriving later, it would move the open form.
  let forecast = $state.raw<{ hour?: ForecastHour; route: string }>()
  const forecastRead = () => restoreId != null || (route.data != null && forecast?.route === route.data.uuid)
  $effect(() => {
    if (route.data == null || forecastRead()) return
    const { blockFk, regionFk, uuid } = route.data
    const done = (hour?: ForecastHour) => (forecast = { hour, route: uuid })
    if (forecastOff(global.userRegions, regionFk)) done()
    // Without its forecast the form still works, so a failed read opens it.
    else void readCurrentHour(blockFk).then(done, () => done())
  })

  const seed = (): Partial<AscentFormInput> => {
    // `remove()` and not just dropping the array: it alone aborts the transfer, deletes the staged object and
    // revokes the preview.
    for (const upload of uploads) {
      upload.remove()
    }
    uploads = []
    reopened = reopenCreate(store, restoreId)
    uuid = reopened?.args.uuid ?? randomId()
    return reopened?.args ?? {}
  }

  const routeHref = $derived(entityHref('routes', page.params.id!))

  const denied = $derived(
    route.data == null || canLogAscent(global.userRegions, route.data)
      ? undefined
      : {
          description: m.regions_notMember(),
          primaryAction: { href: routeHref, label: m.routes_viewRoute() },
          title: m.form_noPermissionTitle(),
        },
  )

  // Record-first media: the ascent is created on submit; pending uploads then finalize against it
  // in the background while the form returns to the route, which already exists.
  // One per form: saving again after a lost answer, or the queue sending late, makes one ascent.
  let uuid = randomId()

  const submit = async (values: AscentFormInput) => {
    const created = await createAscent({ ...values, uuid }, { direct: uploads.length > 0 })
    await reopened?.requeue()
    const id = created.data?.id
    if (id != null) void finalizeMediaUploads(uploads, { id, type: 'ascent' })
    return created
  }
</script>

<svelte:head>
  <title>{m.routes_logAscent()} – {PUBLIC_APPLICATION_NAME}</title>
</svelte:head>

<!-- Open from the notice on this same route changes no row, so nothing else would seed it. -->
{#key restoreId}
  <Form
    cancelTo={routeHref}
    {denied}
    {seed}
    {store}
    {submit}
    submitLabel={m.common_save()}
    title={m.routes_logAscent()}
    waitFor={[
      { notFound: m.routes_notFound(), resource: route, whole: false },
      { frames: true, notFound: m.blocks_notFound(), resource: block, whole: false },
      refusalsWait(restoreId),
      readyWait(forecastRead),
    ]}
  >
    {#snippet fields([route, block])}
      <AscentFormFields
        {block}
        form={store}
        prefill={restoreId == null ? forecast?.hour : undefined}
        {route}
        bind:uploads
      />
    {/snippet}
  </Form>
{/key}
