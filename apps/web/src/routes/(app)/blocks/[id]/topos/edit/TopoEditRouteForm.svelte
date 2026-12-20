<script lang="ts">
  import ErrorState from '$lib/components/ErrorState/ErrorState.svelte'
  import { createConflicts } from '$lib/components/forms/conflicts.svelte'
  import FormError from '$lib/components/forms/fields/FormError.svelte'
  import { serverWait } from '$lib/components/forms/gate/serverWait.svelte'
  import { createFormStore } from '$lib/components/forms/store.svelte'
  import type { BlockDetail } from '$lib/entities/block/dto'
  import { entityHref } from '$lib/entities/href'
  import { routeActionSchema, type RouteDetail } from '$lib/entities/route/dto'
  import { routeEditSeed, routeEditWas } from '$lib/entities/route/editSeed'
  import RouteFormFields from '$lib/entities/route/RouteFormFields.svelte'
  import { updateRoute } from '$lib/entities/route/writes'
  import { m } from '$lib/paraglide/messages'
  import { untrack } from 'svelte'
  import { showSubmitFailure } from './submitFailure'

  interface Props {
    block: BlockDetail
    /** Close the surface. Only called after a submit resolves successfully. */
    onSaved: () => void
    /** A save is in flight, for the caller's Save button. */
    pending?: boolean
    /** Hydrated: the caller does not mount this until the related rows are local. */
    route: RouteDetail
    /** The route waits for the server's copy and offers no save, for the caller's Save button. */
    waiting?: boolean
  }

  // eslint-disable-next-line no-useless-assignment -- `waiting` is written for the modal, which reads the binding
  let { block, onSaved, pending = $bindable(false), route, waiting = $bindable(false) }: Props = $props()

  const wait = serverWait(
    () => route,
    'routes',
    () => route.id,
  )
  const waitState = $derived(wait.state({ href: entityHref('routes', route.id), label: m.routes_viewRoute() }))
  $effect.pre(() => {
    waiting = waitState != null
  })

  // The caller mounts this per open and per route, so one seed at init covers both.
  const store = createFormStore(routeActionSchema)
  const seed = untrack(() => routeEditSeed(route))
  store.fields.set(seed)
  const conflicts = createConflicts(() => !route.pending && routeEditSeed(route))

  // `updateRoute` names the route screen; this surface stays put and ignores it.
  async function save(event: SubmitEvent) {
    event.preventDefault()
    const element = event.currentTarget as HTMLFormElement
    if (pending) return
    pending = true
    try {
      const outcome = await store.submit((values) =>
        updateRoute(values, routeEditWas(conflicts.basis(seed), values)).catch(conflicts.note),
      )
      if (outcome.kind === 'done') onSaved()
      else showSubmitFailure(element, outcome.kind)
    } finally {
      pending = false
    }
  }
</script>

{#if waitState == null}
  <form id="topo-edit-route-form" class="space-y-4" oninput={store.capture} onsubmit={save}>
    <FormError form={store} />

    <RouteFormFields allowMedia={false} {block} {conflicts} form={store} {route} />
  </form>
{:else}
  <ErrorState {...waitState} />
{/if}
