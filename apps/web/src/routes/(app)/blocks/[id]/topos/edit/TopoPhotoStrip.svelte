<script lang="ts">
  import MenuRow from '$lib/components/controls/MenuRow.svelte'
  import Icon from '$lib/components/display/visual/Icon/Icon.svelte'
  import Image from '$lib/components/display/visual/Image/Image.svelte'
  import LoadingIndicator from '$lib/components/feedback/states/LoadingIndicator.svelte'
  import Modal from '$lib/components/overlay/Modal/Modal.svelte'
  import type { TopoView } from '$lib/entities/guidebook/topo/model/dto'
  import { m } from '$lib/paraglide/messages.js'
  import { isOnline } from '$lib/ui/connectivity/online.svelte'
  import { motion } from '$lib/ui/context/motion.svelte'
  import { flip } from 'svelte/animate'
  import { fade, fly } from 'svelte/transition'

  interface Props {
    currentTopoId: number | undefined
    /** Deleting offers the removal choice, which needs a connection: offline the row shows disabled. */
    deleteNeedsConnection?: boolean
    onAddPhoto: () => void
    onDeletePhoto: () => void
    /** Persist a new photo order (called once a drag-reorder gesture settles). Omitted, no grip:
     *  the server keeps unlisted photos after the listed ones, so a partial list reorders unseen ones. */
    onReorder?: (orderedIds: number[]) => void
    onReplacePhoto: (topoId: number) => void
    onSelect: (topoId: number) => void
    /** An upload is in flight; disables the add button and shows a spinner. */
    photoBusy: boolean
    topos: Pick<TopoView, 'id' | 'imagePath'>[]
    /** The photo count once the list is answered; until then titles name a position only. */
    total?: number
  }

  const {
    currentTopoId,
    deleteNeedsConnection = false,
    onAddPhoto,
    onDeletePhoto,
    onReorder,
    onReplacePhoto,
    onSelect,
    photoBusy,
    topos,
    total,
  }: Props = $props()

  let photoMenuOpen = $state(false)
  const addDisabled = $derived(photoBusy || !isOnline())

  // Pointer-drag photo reorder state (works on touch).
  let reorderFrom = $state<number>()
  let reorderOver = $state<number>()
  let reorderActive = $state(false)
  let reorderStart = { x: 0, y: 0 }

  function onThumbPointerDown(event: PointerEvent, index: number) {
    reorderFrom = index
    reorderStart = { x: event.clientX, y: event.clientY }
    reorderActive = false
  }

  function onReorderMove(event: PointerEvent) {
    if (reorderFrom == null) return
    if (!reorderActive && Math.hypot(event.clientX - reorderStart.x, event.clientY - reorderStart.y) > 8) {
      reorderActive = true
    }
    if (!reorderActive) return
    const el = document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-thumb-index]')
    reorderOver = el instanceof HTMLElement ? Number(el.dataset.thumbIndex) : undefined
  }

  function onReorderUp() {
    const from = reorderFrom
    const to = reorderOver
    const active = reorderActive
    reorderFrom = undefined
    reorderOver = undefined
    reorderActive = false
    if (!active || from == null || to == null || from === to) return

    const ids = topos.map((topo) => topo.id)
    const [moved] = ids.splice(from, 1)
    ids.splice(to, 0, moved)
    onReorder?.(ids)
  }
</script>

<!-- fallow-ignore-next-line complexity -- over from the offline Add tile and Replace row; covered by TopoPhotoStrip.svelte.test -->
<svelte:window onpointermove={onReorderMove} onpointerup={onReorderUp} />

<!-- Photo strip. Reorder is driven from the per-thumb grip handle (touch-none); the thumb body
   keeps touch-pan-x so a swipe scrolls the strip and a tap selects the photo. -->
<div class="no-page-zoom pointer-events-auto flex items-start gap-2 overflow-x-auto pb-1">
  {#each topos as topo, index (topo.id)}
    <div class="flex shrink-0 flex-col items-center gap-1" animate:flip={{ duration: 200 }}>
      <div
        data-thumb-index={index}
        class={[
          'relative h-16 w-16 touch-pan-x overflow-hidden rounded-lg border-2 shadow-lg transition-opacity',
          topo.id === currentTopoId ? 'border-primary-500' : 'border-surface-50-950/60',
          reorderActive && index === reorderFrom && 'opacity-40',
          reorderActive && index === reorderOver && index !== reorderFrom && 'ring-primary-500 ring-2',
        ]}
        role="listitem"
      >
        <button
          type="button"
          class="h-full w-full"
          aria-label={m.topos_alt()}
          aria-pressed={topo.id === currentTopoId}
          onclick={() => onSelect(topo.id)}
        >
          <Image path={topo.imagePath} alt={m.topos_alt()} class="h-full w-full" fit="cover" previewWidth={256} />
        </button>

        <span
          class="bg-surface-950/55 pointer-events-none absolute bottom-1 left-1 rounded px-1 text-[0.65rem] font-bold text-white tabular-nums"
        >
          {index + 1}
        </span>

        {#if topo.id === currentTopoId}
          <Modal
            backdrop
            bind:open={photoMenuOpen}
            title={total == null
              ? m.topos_positionUncounted({ position: index + 1 })
              : m.topos_position({ position: index + 1, total })}
          >
            {#snippet trigger(props)}
              <button
                {...props}
                type="button"
                class="bg-surface-950/60 absolute top-1 right-1 flex size-6 items-center justify-center rounded-lg text-white shadow"
                aria-label={m.common_more()}
                title={m.common_more()}
                onpointerdown={(event) => event.stopPropagation()}
                onclick={(event) => {
                  event.stopPropagation()
                  photoMenuOpen = true
                }}
                transition:fade
              >
                <Icon name="more" size={15} />
              </button>
            {/snippet}

            <div class="flex flex-col gap-1 pb-2">
              <MenuRow
                icon="image"
                label={m.topos_replacePhoto()}
                description={isOnline() ? m.topos_replacePhotoSub() : m.topos_addPhotoOffline()}
                disabled={!isOnline()}
                onclick={() => {
                  photoMenuOpen = false
                  onReplacePhoto(topo.id)
                }}
              />
              <MenuRow
                destructive
                icon="trash"
                label={m.topos_deletePhoto()}
                description={deleteNeedsConnection && !isOnline()
                  ? m.topos_deletePhotoOffline()
                  : m.topos_deletePhotoSub()}
                disabled={deleteNeedsConnection && !isOnline()}
                onclick={() => {
                  photoMenuOpen = false
                  onDeletePhoto()
                }}
              />
            </div>
          </Modal>
        {/if}
      </div>

      <!-- Drag handle below the current thumb. Held, disabled, until reordering is allowed, so the
           strip does not grow when it is. -->
      {#if topo.id === currentTopoId}
        <button
          type="button"
          class="bg-surface-950/60 flex h-6 w-16 cursor-grab touch-none items-center justify-center rounded-lg text-white shadow disabled:cursor-default disabled:opacity-40"
          aria-label={m.topos_dragToReorder()}
          disabled={onReorder == null}
          title={m.topos_dragToReorder()}
          onpointerdown={(event) => onReorder != null && onThumbPointerDown(event, index)}
          transition:fly={{ duration: motion(150), y: -12 }}
        >
          <Icon name="grip-horizontal" size={15} />
        </button>
      {/if}
    </div>
  {/each}

  <button
    type="button"
    class="bg-surface-950/40 flex h-16 min-w-16 shrink-0 flex-col items-center justify-center gap-0.5 rounded-lg border-2 border-dashed border-white/40 px-2 text-white shadow-lg disabled:opacity-40"
    aria-label={m.topos_addPhoto()}
    title={isOnline() ? m.topos_addPhoto() : m.topos_addPhotoOffline()}
    disabled={addDisabled}
    onclick={onAddPhoto}
  >
    {#if photoBusy}
      <LoadingIndicator class="items-center" />
    {:else}
      <!-- An upload cannot wait in the device queue, as in MediaGrid; the title says why. -->
      <Icon name={isOnline() ? 'plus' : 'no-signal'} size={18} />
      <!-- Both labels share one grid cell so the tile keeps the wider width in either state. -->
      <span class="grid text-[0.6rem] font-bold tracking-wide whitespace-nowrap uppercase">
        <span class="col-start-1 row-start-1 text-center" class:invisible={!isOnline()}>{m.common_add()}</span>
        <span class="col-start-1 row-start-1 text-center" class:invisible={isOnline()}>
          {m.topos_addPhotoOfflineShort()}
        </span>
      </span>
    {/if}
  </button>
</div>
