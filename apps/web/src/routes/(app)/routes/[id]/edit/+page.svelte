<script lang="ts">
  import { page } from '$app/state'
  import { PUBLIC_APPLICATION_NAME } from '$env/static/public'
  import Form from '$lib/components/forms/core/Form.svelte'
  import { createFormStore } from '$lib/components/forms/core/store.svelte'
  import { editSession } from '$lib/components/forms/seed/gate/editSession.svelte'
  import { rowNid } from '$lib/entities/device/deviceId.svelte'
  import { blockDetail } from '$lib/entities/guidebook/block/model/resources.svelte'
  import { ROUTE_LISTS, routeEditSeed, routeRestore } from '$lib/entities/guidebook/route/form/editSeed'
  import RouteFormFields from '$lib/entities/guidebook/route/form/RouteFormFields.svelte'
  import type { RouteDetail, RouteFormInput } from '$lib/entities/guidebook/route/model/dto'
  import { routeDetail } from '$lib/entities/guidebook/route/model/resources.svelte'
  import { updateRoute } from '$lib/entities/guidebook/route/write/writes'
  import { entityHref } from '$lib/entities/ref/href'
  import { m } from '$lib/paraglide/messages'
  import { getGlobalState } from '$lib/ui/context/global.svelte'
  import { canEditRoute } from '@grnyte/shared/entities/guidebook/route/permissions'
  import { routeActionSchema } from '@grnyte/shared/entities/guidebook/route/schema'
  import { routeEditWas } from '@grnyte/shared/entities/guidebook/route/was'

  const global = getGlobalState()
  const store = createFormStore(routeActionSchema)
  const route = routeDetail(rowNid('routes', () => page.params.id))
  // The block the route lives on frames the form (breadcrumb, region, hidden blockId).
  const block = blockDetail(() => route.data?.blockFk ?? -1)
  const routeHref = $derived(entityHref('routes', page.params.id!))
  const session = editSession<RouteDetail, ReturnType<typeof routeEditSeed>>(
    'routes',
    () => route.data,
    (row) => canEditRoute(global.userRegions, row),
    () => ({ href: routeHref, label: m.routes_viewRoute() }),
    routeEditSeed,
  )
  // Opened from a refusal notice: the refused edits laid on the device's row.
  let restoredRoute = $state<RouteDetail>()

  const seed = (route: RouteDetail) => {
    const seeded = routeEditSeed(route)
    const writes = session.seed(seeded, { lists: ROUTE_LISTS })
    restoredRoute = undefined
    if (writes.length === 0) return seeded
    const restored = routeRestore(route, writes)
    restoredRoute = restored.route
    return restored.values
  }

  const submit = (values: RouteFormInput) => session.save((basis) => updateRoute(values, routeEditWas(basis, values)))
</script>

<svelte:head>
  <title>{m.routes_editRoute()} – {PUBLIC_APPLICATION_NAME}</title>
</svelte:head>

<!-- `whole` on the route: the explore map syncs bare routes, and an empty tag list is a valid
     submission meaning "remove them all". `was` has to describe lists that were read whole. -->
<!-- Open from a notice on this same route changes no row, so nothing else would seed it again. -->
{#key session.restoreId}
  <Form
    cancelTo={routeHref}
    denied={session.denied}
    {store}
    {submit}
    seed={([route]) => seed(route)}
    submitLabel={m.common_save()}
    title={m.routes_editRoute()}
    waitFor={[
      { notFound: m.routes_notFound(), resource: route, whole: true },
      { frames: true, notFound: m.blocks_notFound(), resource: block, whole: false },
    ]}
  >
    {#snippet fields([route, block])}
      <RouteFormFields {block} conflicts={session.conflicts} form={store} route={restoredRoute ?? route} />
    {/snippet}
  </Form>
{/key}
