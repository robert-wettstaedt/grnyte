<script lang="ts">
  import { page } from '$app/state'
  import { PUBLIC_APPLICATION_NAME } from '$env/static/public'
  import { refusalsWait, reopenCreate, type Reopened } from '$lib/components/feedback/WriteOutcomes/kept'
  import Form from '$lib/components/forms/core/Form.svelte'
  import { randomId } from '$lib/components/forms/core/randomId'
  import { createFormStore } from '$lib/components/forms/core/store.svelte'
  import { noEditPermission } from '$lib/components/forms/seed/gate/gate'
  import { rowNid, rowRef } from '$lib/entities/device/deviceId.svelte'
  import { blockDetail } from '$lib/entities/guidebook/block/model/resources.svelte'
  import { finalizeMediaUploads, type MediaUpload } from '$lib/entities/guidebook/file/upload/upload-manager.svelte'
  import RouteFormFields from '$lib/entities/guidebook/route/form/RouteFormFields.svelte'
  import { routeActionSchema, type RouteFormInput } from '$lib/entities/guidebook/route/model/dto'
  import { canAddRoute } from '$lib/entities/guidebook/route/model/permissions'
  import { waitForRoute } from '$lib/entities/guidebook/route/model/resources.svelte'
  import { createRoute } from '$lib/entities/guidebook/route/write/writes'
  import { entityHref } from '$lib/entities/ref/href'
  import { m } from '$lib/paraglide/messages'
  import { getGlobalState } from '$lib/ui/context/global.svelte'

  const global = getGlobalState()
  const store = createFormStore(routeActionSchema)
  // Opened from its refusal notice: the refused create under its own uuid, read in the seed.
  const restoreId = page.url.searchParams.get('restore')
  let reopened: Reopened<RouteFormInput> | undefined
  const block = blockDetail(rowNid('blocks', () => page.params.id))

  const blockHref = $derived(entityHref('blocks', page.params.id!))

  const denied = $derived(
    block.data == null || canAddRoute(global.userRegions, block.data)
      ? undefined
      : noEditPermission({ href: blockHref, label: m.blocks_viewBlock() }),
  )

  let uploads = $state<MediaUpload[]>([])

  // `remove()` and not just dropping the array: only it aborts the transfer and deletes the
  // staged object, so media picked for one block cannot finalize against another.
  const seed = ([block]: [{ id: number; uuid: string }, unknown]) => {
    for (const upload of uploads) {
      upload.remove()
    }
    uploads = []
    reopened = reopenCreate(store, restoreId)
    uuid = reopened?.args.uuid ?? uuid
    return { ...reopened?.args, blockId: rowRef(block) }
  }

  // One per form: saving again after a refusal, or the queue sending late, makes one route.
  let uuid = randomId()

  // Record-first media: the route is created on submit; pending uploads then finalize against it in
  // the background while the form leaves for the new route, once Zero has synced its row.
  const submit = async (values: RouteFormInput) => {
    const created = await createRoute({ ...values, uuid }, { direct: uploads.length > 0 })
    await reopened?.requeue()
    const id = created.data?.id
    if (id != null) {
      void finalizeMediaUploads(uploads, { id, type: 'route' })
      await waitForRoute(id)
    }
    return created
  }
</script>

<svelte:head>
  <title>{m.routes_addRoute()} – {PUBLIC_APPLICATION_NAME}</title>
</svelte:head>

<Form
  cancelTo={blockHref}
  {denied}
  {seed}
  {store}
  {submit}
  submitLabel={m.common_add()}
  title={m.routes_addRoute()}
  waitFor={[{ notFound: m.blocks_notFound(), resource: block, whole: false }, refusalsWait(restoreId)]}
>
  {#snippet fields([block])}
    <RouteFormFields {block} form={store} bind:uploads />
  {/snippet}
</Form>
