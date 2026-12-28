<script lang="ts">
  import RouteRow from '$lib/components/display/entity/EntityRow/RouteRow.svelte'
  import Icon from '$lib/components/display/visual/Icon/Icon.svelte'
  import { randomId } from '$lib/components/forms/core/randomId'
  import { createFormStore } from '$lib/components/forms/core/store.svelte'
  import FormError from '$lib/components/forms/fields/wrapper/FormError.svelte'
  import Modal from '$lib/components/overlay/Modal/Modal.svelte'
  import { rowRef } from '$lib/entities/device/deviceId.svelte'
  import type { FaClimber } from '$lib/entities/guidebook/attributes/firstAscensionist/model/FirstAscentField.svelte'
  import type { BlockDetail } from '$lib/entities/guidebook/block/model/dto'
  import RouteFormFields from '$lib/entities/guidebook/route/form/RouteFormFields.svelte'
  import { type RouteListItem } from '$lib/entities/guidebook/route/model/dto'
  import { createRoute } from '$lib/entities/guidebook/route/write/writes'
  import { m } from '$lib/paraglide/messages'
  import { getGlobalState } from '$lib/ui/context/global.svelte'
  import { motion } from '$lib/ui/context/motion.svelte'
  import { gradeLabel } from '@grnyte/shared/entities/guidebook/grade/label'
  import { routeActionSchema } from '@grnyte/shared/entities/guidebook/route/schema'
  import { tick } from 'svelte'
  import { flip } from 'svelte/animate'
  import { fade, slide } from 'svelte/transition'
  import { showSubmitFailure } from './submitFailure'

  /** The block-route-list shape (a subset of RouteListItem): enough for the picker rows. */
  type RouteCandidate = Pick<RouteListItem, 'description' | 'gradeFk' | 'id' | 'name' | 'rating' | 'tags'>

  interface Props {
    block: BlockDetail
    /** Block routes not yet drawn on this photo. */
    candidates: RouteCandidate[]
    /** Add the given route's line to the current photo (and select it for drawing). */
    onAdd: (routeId: number) => void
  }

  const { block, candidates, onAdd }: Props = $props()
  const global = getGlobalState()

  const duration = $derived(motion(150))

  let open = $state(false)
  let query = $state('')
  let newRouteOpen = $state(false)

  // One store per open, so nothing from the last open survives, and it outlives the two steps' forms.
  let store = $state.raw(createFormStore(routeActionSchema))
  let submitting = $state(false)

  // Held here, not in RouteFormFields: stepping Back unmounts it, and these four live in component
  // state. Losing only some of them on the way back is a half-reset that creates a gradeless route.
  let firstAscents = $state<FaClimber[]>()
  let gradeFk = $state<number>()
  let rating = $state<number>()
  let tags = $state<string[]>()

  // A route on another block, or already on this photo, has nothing to offer here: leaving would lose the lines.
  const offersSimilar = (route: RouteListItem) => candidates.some((candidate) => candidate.id === route.id)

  const filtered = $derived(candidates.filter((route) => route.name.toLowerCase().includes(query.trim().toLowerCase())))

  // Open fresh at step 1 every time. Resetting on open (not close) also avoids a flicker
  // where the closing animation would briefly show the reset state.
  function openSheet() {
    query = ''
    newRouteOpen = false
    firstAscents = undefined
    gradeFk = undefined
    rating = undefined
    tags = undefined
    store = createFormStore(routeActionSchema)
    store.fields.set({ blockId: rowRef(block) })
    uuid = randomId()
    open = true
  }

  // Close before delegating: `onAdd` selects the route, which unmounts the sheet this one is
  // nested in, and a dialog torn down while a nested one deactivates throws out of focus-trap.
  function pick(routeId: number) {
    open = false
    onAdd(routeId)
  }

  // The preview nests in this sheet, so it closes first: see the nested `Modal` rule in AGENTS.md.
  async function pickSimilar(routeId: number, closePreview: () => void) {
    closePreview()
    await tick()
    pick(routeId)
  }

  // One per opening: saving again after a refusal, or the queue sending late, makes one route.
  let uuid = randomId()

  // Both "Quick line" (step 1) and the new-route form (step 2) create a route; a quick line sends
  // only the block (empty name, no grade), whatever step 2 holds.
  async function add(event: SubmitEvent, quick: boolean) {
    event.preventDefault()
    const element = event.currentTarget as HTMLFormElement
    if (submitting) return
    submitting = true
    try {
      const outcome = await store.submit((values) =>
        createRoute({ ...(quick ? { blockId: values.blockId } : values), uuid }),
      )
      if (outcome.kind !== 'done') return showSubmitFailure(element, outcome.kind)
      const id = outcome.result.data?.id
      if (id != null) {
        open = false
        onAdd(id)
      }
    } finally {
      submitting = false
    }
  }
</script>

<!-- Declared out here (not inside <Modal>) so `footer` can reference it conditionally without
     Svelte implicitly binding it as a Modal prop or using it before declaration. -->
{#snippet stepOneFooter()}
  <!-- Pinned as the sheet footer so it stays reachable without scrolling past the route list. -->
  <form class="w-full space-y-3" onsubmit={(event) => add(event, true)}>
    <FormError form={store} />

    <p class="text-surface-600-400 text-center text-xs font-bold tracking-wide uppercase">{m.topos_orCreateNew()}</p>

    <div class="grid grid-cols-2 gap-2">
      <button
        class="preset-tonal-surface border-surface-200-800 rounded-xl border p-3 text-left"
        type="submit"
        disabled={submitting}
      >
        <span class="block text-sm font-bold">{m.topos_quickLine()}</span>
        <span class="text-surface-600-400 mt-0.5 block text-xs">{m.topos_quickLineSub()}</span>
      </button>

      <button
        class="preset-tonal-primary border-primary-500/40 rounded-xl border p-3 text-left"
        type="button"
        onclick={() => (newRouteOpen = true)}
      >
        <span class="block text-sm font-bold">{m.topos_newRoute()}</span>
        <span class="mt-0.5 block text-xs opacity-80">{m.topos_newRouteSub()}</span>
      </button>
    </div>
  </form>
{/snippet}

<!-- Step 2 lives in the sheet header (outside the form): Back on the left, save-as-check on the
     right in place of the default close button. The check submits the form via its `form` id. -->
{#snippet stepTwoBack()}
  <button
    class="btn-icon preset-filled-surface-200-800 shrink-0"
    type="button"
    aria-label={m.common_back()}
    onclick={() => (newRouteOpen = false)}
  >
    <Icon name="arrow-left" />
  </button>
{/snippet}

{#snippet stepTwoSave()}
  <button
    class="btn-icon preset-filled-primary-500 shrink-0"
    type="submit"
    form="topo-new-route-form"
    aria-label={m.common_add()}
    disabled={submitting}
  >
    <Icon name="check" />
  </button>
{/snippet}

{#snippet drawSimilar(route: RouteListItem, close: () => void)}
  <button class="btn preset-filled-primary-500 w-full" type="button" onclick={() => pickSimilar(route.id, close)}>
    {m.topos_addRouteToPhoto()}
  </button>
{/snippet}

<!-- Desktop: overlay the routes panel exactly (same position/size, one z above) so it fully
     covers it instead of floating beside it. Mobile: opened from inside the routes sheet, so Modal
     stacks it over that one. Either way only one surface is ever visible. -->
<Modal
  bind:open
  title={newRouteOpen ? m.topos_newRoute() : m.topos_addRouteToPhoto()}
  backdrop
  panel
  panelClass="fixed inset-y-0 right-0 z-50"
  contentClass="h-full w-94 rounded-none border-y-0 border-r-0 lg:w-105"
  snapPoints={[0.9]}
  footer={newRouteOpen ? undefined : stepOneFooter}
  headerLeft={newRouteOpen ? stepTwoBack : undefined}
  headerRight={newRouteOpen ? stepTwoSave : undefined}
>
  {#snippet trigger(props)}
    <button {...props} class="btn preset-filled-primary-500 h-11 w-full" type="button" onclick={openSheet}>
      <Icon name="plus" size={18} />
      {m.topos_addRouteToPhoto()}
    </button>
  {/snippet}

  <!-- `in:` only on both steps: an out-fade would keep the outgoing step in the layout while the
       incoming one is already there, which shifts the sheet mid-swap. -->
  {#if newRouteOpen}
    <!-- Step 2: the full new-route form fills the sheet. Same fields as everywhere else, minus the
         media picker: this screen already owns a photo upload of its own. -->
    <form
      id="topo-new-route-form"
      class="space-y-4"
      oninput={store.capture}
      onsubmit={(event) => add(event, false)}
      in:fade={{ duration }}
    >
      <FormError form={store} />

      <RouteFormFields
        allowMedia={false}
        {block}
        bind:firstAscents
        form={store}
        bind:gradeFk
        bind:rating
        similar={{ action: drawSimilar, offers: offersSimilar }}
        bind:tags
      />
    </form>
  {:else}
    <!-- Step 1: pick an existing route to draw on this photo. -->
    <!-- ponytail: pb clears the mobile sheet's *fixed* footer (~120px); Modal's own pb-20 is too
         small. On desktop the panel footer is a normal flex row (not fixed), so no clearance needed.
         Bump if the footer grows. -->
    <div class="space-y-2 pb-36 md:pb-0" in:fade={{ duration }}>
      <div class="relative">
        <input
          class="input h-11 pr-10 [&::-webkit-search-cancel-button]:appearance-none"
          type="search"
          placeholder={m.topos_searchRoutes()}
          bind:value={query}
        />
        {#if query}
          <button
            class="btn-icon absolute inset-y-0 right-1 my-auto"
            type="button"
            aria-label={m.common_clear()}
            onclick={() => (query = '')}
          >
            <Icon name="close" size={14} />
          </button>
        {/if}
      </div>

      {#if filtered.length === 0}
        <p class="text-surface-600-400 py-4 text-center text-sm">{m.topos_selectRoutePrompt()}</p>
      {:else}
        <!-- No inner max-height/scroll: the sheet (mobile) and panel body (desktop) already scroll.
             A cap here would truncate the list mid-panel with dead space below. -->
        <nav class="flex flex-col gap-1.5">
          {#each filtered as route (route.id)}
            <div transition:slide={{ duration }} animate:flip={{ duration }}>
              <RouteRow
                {route}
                grade={gradeLabel(global.grades, global.gradingScale, route.gradeFk)}
                onclick={() => pick(route.id)}
              />
            </div>
          {/each}
        </nav>
      {/if}
    </div>
  {/if}
</Modal>
