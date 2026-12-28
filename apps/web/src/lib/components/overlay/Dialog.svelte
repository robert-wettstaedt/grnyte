<script lang="ts">
  import Icon from '$lib/components/display/visual/Icon/Icon.svelte'
  import LoadingIndicator from '$lib/components/feedback/states/LoadingIndicator.svelte'
  import { m } from '$lib/paraglide/messages'
  import type { DialogRootProps } from '@skeletonlabs/skeleton-svelte'
  import { Dialog, Portal } from '@skeletonlabs/skeleton-svelte'
  import { untrack, type Snippet } from 'svelte'
  import type { HTMLButtonAttributes } from 'svelte/elements'
  import { getEnclosingModal, scrimLevel } from './Modal/layout/depth'
  import { returnFocus } from './returnFocus'

  type Action = () => Promise<unknown> | void

  // Decided here, so a caller cannot pass the library's own: where focus stays and goes back to, and a press beside it.
  interface Props extends Omit<
    DialogRootProps,
    'closeOnInteractOutside' | 'finalFocusEl' | 'restoreFocus' | 'trapFocus'
  > {
    content?: Snippet
    /** The main action deletes, removes or leaves, so it renders in the error colour. */
    destructive?: boolean
    onsave?: Action
    saveText?: string
    /** A second action beside the main one, closing the dialog like it. Renders only with `onsave`. */
    secondary?: { onclick: Action; text: string }
    title?: string
    /** asChild: spread the given props onto your own focusable element so it becomes the trigger. */
    trigger?: Snippet<[HTMLButtonAttributes]>
  }

  const {
    content,
    destructive = false,
    onsave,
    saveText = m.common_save(),
    secondary,
    title,
    trigger,
    ...props
  }: Props = $props()

  // A caller without `open` still gets a dialog that closes after its action, not one left to its row's unmount.
  let ownOpen = $state(untrack(() => props.defaultOpen ?? false))
  const open = $derived(props.open ?? ownOpen)
  const setOpen = (details: { open: boolean }) => {
    ownOpen = details.open
    props.onOpenChange?.(details)
  }

  // In a sheet or panel: above it, and holding it open for as long as this is.
  const sheet = getEnclosingModal()
  const stacking = sheet && `z-index: ${scrimLevel(sheet.depth)}`
  $effect(() => {
    if (open) return sheet?.hold()
  })

  // Not the library's own return: it reads our props at that point, and the row that owns them may be gone.
  let header: HTMLElement | undefined
  // Safari does not focus a tapped button, so the trigger is noted from its click.
  let pressed: Element | null = null
  $effect(() => {
    if (!open) return
    const giveBack = returnFocus(pressed ?? document.activeElement, header?.parentElement)
    return () => {
      pressed = null
      giveBack()
    }
  })

  let running = $state<'main' | 'secondary'>()
  const run = async (which: 'main' | 'secondary', action: Action) => {
    if (running != null) return
    running = which
    try {
      await action()
      setOpen({ open: false })
    } finally {
      running = undefined
    }
  }
</script>

{#snippet actionButton(which: 'main' | 'secondary', action: Action, text: string, preset: string)}
  <button
    disabled={running != null}
    type="button"
    class="btn {preset} w-full md:w-auto"
    onclick={() => run(which, action)}
  >
    {#if running === which}
      <LoadingIndicator />
    {/if}

    {text}
  </button>
{/snippet}

<!-- trapFocus also for a step that is not modal: the media viewer's, whose own trap would not let Tab back into it.
     In a sheet, the backdrop closes it on the finished tap: the library closes on the press, and its click would then
     reach the sheet, which takes pointer events again while the page under a dialog has none. -->
<Dialog
  {...props}
  {...sheet && { closeOnInteractOutside: false }}
  {open}
  onOpenChange={setOpen}
  restoreFocus={false}
  trapFocus
>
  {#if trigger != null}
    <Dialog.Trigger element={trigger} onclick={(event) => (pressed = event.currentTarget)} />
  {/if}

  <Portal>
    <Dialog.Backdrop
      class="bg-surface-50-950/50 fixed inset-0 z-50 backdrop-blur-sm {sheet ? 'pointer-events-auto' : ''}"
      style={stacking}
      onclick={() => sheet && setOpen({ open: false })}
    />

    <Dialog.Positioner class="fixed inset-0 z-50 flex items-center justify-center p-4" style={stacking}>
      <Dialog.Content
        class="card bg-surface-100-900 max-h-[90vh] w-full space-y-4 overflow-y-auto p-4 shadow-xl {secondary == null
          ? 'md:w-md'
          : 'md:w-lg'}"
      >
        <header bind:this={header} class="flex items-center justify-between">
          <Dialog.Title class="text-lg font-bold">{title}</Dialog.Title>

          <Dialog.CloseTrigger
            class="btn-icon preset-filled-surface-200-800 hover:preset-tonal"
            aria-label={m.common_close()}
          >
            <Icon name="close" />
          </Dialog.CloseTrigger>
        </header>

        <Dialog.Description class="opacity-60">
          {@render content?.()}
        </Dialog.Description>

        {#if onsave != null}
          <!-- DOM order is the desktop row and the Tab order; mobile stacks it reversed, main on top. -->
          <footer class="flex flex-col-reverse gap-2 md:flex-row md:justify-end">
            <Dialog.CloseTrigger class="btn preset-tonal mt-2 w-full md:mt-0 md:w-auto">
              {m.common_cancel()}
            </Dialog.CloseTrigger>

            {#if secondary != null}
              {@render actionButton('secondary', secondary.onclick, secondary.text, 'preset-tonal')}
            {/if}

            {@render actionButton('main', onsave, saveText, destructive ? 'preset-filled-error-500' : 'preset-filled')}
          </footer>
        {/if}
      </Dialog.Content>
    </Dialog.Positioner>
  </Portal>
</Dialog>
