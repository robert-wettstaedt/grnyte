<script lang="ts">
  import Icon from '$lib/components/display/visual/Icon/Icon.svelte'
  import { FRAME_BOX } from '$lib/components/overlay/Modal/layout/placement'
  import PillHost from '$lib/components/status/pill/PillHost.svelte'
  import { m } from '$lib/paraglide/messages'
  import { createPillSurface } from '$lib/ui/connectivity/pill.svelte'
  import { resetOnNavigate } from '$lib/ui/navigation/scroll'
  import { Dialog, Portal } from '@skeletonlabs/skeleton-svelte'
  import NavFooter from './NavFooter.svelte'
  import SheetHeading from './SheetHeading.svelte'
  import { sheetState } from './sheetState.svelte'
  import type { ModalProps } from './types'

  let { children, onclose, open = $bindable() }: ModalProps = $props()

  // This sheet's own pill: what it renders holds it, drawn above its own backdrop.
  const pill = createPillSurface()

  // Keep compatibility with callers that may still set this value.
  $effect(() => {
    if (sheetState.requestSnap != null) {
      sheetState.requestSnap = null
    }
  })
</script>

<Dialog
  {open}
  onOpenChange={(event) => {
    open = event.open
    if (!open) {
      onclose?.()
    }
  }}
  modal={false}
  preventScroll={false}
>
  <Portal>
    <Dialog.Positioner class={[FRAME_BOX, 'left-27 z-50 flex items-start py-2']}>
      <div class="relative flex h-full w-full max-w-sm lg:max-w-md">
        <Dialog.Content
          class="card bg-surface-50-950 border-surface-100-900 relative z-10 flex h-full w-full flex-col overflow-hidden border-2"
          data-sheet-nav
        >
          <header class="flex shrink-0 flex-col gap-2 px-4 py-2 shadow">
            <div class="flex items-start justify-between gap-2">
              <div class="flex min-w-0 flex-1 items-center gap-2">
                <SheetHeading>
                  {#snippet wrapper(column)}
                    <Dialog.Title class="flex min-w-0 flex-col">
                      {@render column()}
                    </Dialog.Title>
                  {/snippet}
                </SheetHeading>
              </div>

              <Dialog.CloseTrigger
                class="btn-icon preset-filled-surface-200-800 shrink-0"
                aria-label={m.common_close()}
              >
                <Icon name="close" />
              </Dialog.CloseTrigger>
            </div>

            {#if sheetState.toolbar}
              {@render sheetState.toolbar()}
            {/if}
          </header>

          <!-- Beside the description, not in it: the dialog's aria-describedby would read the pill. -->
          <PillHost class="relative top-2 z-20 h-0" surface={pill} />
          <Dialog.Description class="min-h-0 flex-1 overflow-x-hidden overflow-y-auto p-4" {@attach resetOnNavigate}>
            {@render children?.()}
          </Dialog.Description>

          <NavFooter />
        </Dialog.Content>
      </div>
    </Dialog.Positioner>
  </Portal>
</Dialog>
