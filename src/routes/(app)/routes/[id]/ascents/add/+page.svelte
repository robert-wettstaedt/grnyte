<script lang="ts">
  import { page } from '$app/state'
  import { PUBLIC_APPLICATION_NAME } from '$env/static/public'
  import AscentFormFields from '$lib/entities/ascent/AscentFormFields.svelte'
  import { ascentActionSchema, type AscentFormInput } from '$lib/entities/ascent/dto'
  import { canLogAscent } from '$lib/entities/ascent/permissions'
  import { createAscent } from '$lib/entities/ascent/writes'
  import { blockDetail } from '$lib/entities/block/resources.svelte'
  import { rowNid } from '$lib/entities/deviceId.svelte'
  import { finalizeMediaUploads, type MediaUpload } from '$lib/entities/file/upload-manager.svelte'
  import { entityHref } from '$lib/entities/href'
  import { routeDetail } from '$lib/entities/route/resources.svelte'
  import Form from '$lib/forms/Form.svelte'
  import { randomId } from '$lib/forms/randomId'
  import { createFormStore } from '$lib/forms/store.svelte'
  import { m } from '$lib/paraglide/messages'
  import { dismissRefusal, refusals } from '$lib/state/engine'
  import { getGlobalState } from '$lib/state/global.svelte'

  const global = getGlobalState()
  const store = createFormStore(ascentActionSchema)
  const route = routeDetail(rowNid('routes', () => page.params.id))
  // The block frames the form's breadcrumb. `-1` while the route loads is the idiom.
  const block = blockDetail(() => route.data?.blockFk ?? -1)

  let uploads = $state<MediaUpload[]>([])

  // `remove()` and not just dropping the array:
  // it is the only thing that aborts the transfer, deletes the staged object and revokes the preview.
  // Opened from the refusal notice: the values that were refused, to correct and save again.
  const restoreId = $derived(page.url.searchParams.get('restore'))
  const restored = () => refusals().find((refusal) => refusal.id === restoreId)

  const seed = (): Partial<AscentFormInput> => {
    for (const upload of uploads) {
      upload.remove()
    }
    uploads = []
    uuid = randomId()
    const refused = restored()
    return refused == null ? {} : JSON.parse(refused.args)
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
    if (restoreId != null) void dismissRefusal(restoreId)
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
      { notFound: m.blocks_notFound(), resource: block, whole: false },
    ]}
  >
    {#snippet fields([route, block])}
      <AscentFormFields {block} form={store} {route} bind:uploads />
    {/snippet}
  </Form>
{/key}
