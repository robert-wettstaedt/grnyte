<script lang="ts">
  import { page } from '$app/state'
  import { PUBLIC_APPLICATION_NAME } from '$env/static/public'
  import { blockDetail } from '$lib/entities/block/resources.svelte'
  import { entityHref } from '$lib/entities/href'
  import { routeActionSchema } from '$lib/entities/route/dto'
  import type { RouteDetail, RouteFormInput } from '$lib/entities/route/dto'
  import { routeEditSeed, routeEditWas, routeRestore } from '$lib/entities/route/editSeed'
  import { canEditRoute } from '$lib/entities/route/permissions'
  import { routeDetail } from '$lib/entities/route/resources.svelte'
  import RouteFormFields from '$lib/entities/route/RouteFormFields.svelte'
  import { updateRoute } from '$lib/entities/route/writes'
  import Form from '$lib/forms/Form.svelte'
  import { noEditPermission } from '$lib/forms/gate/gate'
  import { serverWait } from '$lib/forms/gate/serverWait.svelte'
  import { createFormStore } from '$lib/forms/store.svelte'
  import { conflictBasis } from '$lib/forms/was'
  import { m } from '$lib/paraglide/messages'
  import { dismissRefusal, refusals } from '$lib/state/engine'
  import { getGlobalState } from '$lib/state/global.svelte'

  const global = getGlobalState()
  const store = createFormStore(routeActionSchema)
  const route = routeDetail(() => Number(page.params.id))
  // The block the route lives on frames the form (breadcrumb, region, hidden blockId).
  const block = blockDetail(() => route.data?.blockFk ?? -1)
  // What the form loaded: a save sends the seeded value of each field it changed (`was`).
  let seeded: ReturnType<typeof routeEditSeed>
  const conflicts = conflictBasis()
  // Opened from a refusal notice: the refused edits laid on the device's row, which `was` stays.
  const restoreId = $derived(page.url.searchParams.get('restore'))
  let restoredRoute = $state<RouteDetail>()

  const seed = (route: RouteDetail) => {
    seeded = routeEditSeed(route)
    const refused = refusals().find((refusal) => refusal.id === restoreId)
    restoredRoute = undefined
    if (refused == null) return seeded
    const restored = routeRestore(route, refused.writes ?? [refused.args])
    restoredRoute = restored.route
    return restored.values
  }

  const submit = async (values: RouteFormInput) => {
    const device = route.data?.pending === false ? routeEditSeed(route.data) : undefined
    const saved = await updateRoute(values, routeEditWas(conflicts.basis(seeded, device), values)).catch(conflicts.note)
    if (restoreId != null) void dismissRefusal(restoreId)
    return saved
  }

  const routeHref = $derived(entityHref('routes', Number(page.params.id)))

  const wait = serverWait(
    () => route.data,
    'routes',
    () => page.params.id,
  )
  const denied = $derived(
    route.data == null || canEditRoute(global.userRegions, route.data)
      ? wait.state({ href: routeHref, label: m.routes_viewRoute() })
      : noEditPermission({ href: routeHref, label: m.routes_viewRoute() }),
  )
</script>

<svelte:head>
  <title>{m.routes_editRoute()} – {PUBLIC_APPLICATION_NAME}</title>
</svelte:head>

<!-- `whole` on the route: the explore map syncs bare routes, and an empty tag list is a valid
     submission meaning "remove them all". `was` has to describe lists that were read whole. -->
<!-- Open from a notice on this same route changes no row, so nothing else would seed it again. -->
{#key restoreId}
  <Form
    cancelTo={routeHref}
    {denied}
    {store}
    {submit}
    seed={([route]) => seed(route)}
    submitLabel={m.common_save()}
    title={m.routes_editRoute()}
    waitFor={[
      { notFound: m.routes_notFound(), resource: route, whole: true },
      { notFound: m.blocks_notFound(), resource: block, whole: false },
    ]}
  >
    {#snippet fields([route, block])}
      <RouteFormFields {block} form={store} route={restoredRoute ?? route} />
    {/snippet}
  </Form>
{/key}
