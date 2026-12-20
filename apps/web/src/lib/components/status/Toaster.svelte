<script lang="ts">
  import Icon from '$lib/components/display/visual/Icon/Icon.svelte'
  import LoadingIndicator from '$lib/components/feedback/states/LoadingIndicator.svelte'
  import { m } from '$lib/paraglide/messages'
  import { motion } from '$lib/ui/context/motion.svelte'
  import { toaster } from '$lib/ui/context/toast/toast'
  import { Toast } from '@skeletonlabs/skeleton-svelte'
  import { onMount } from 'svelte'
  import { SvelteSet } from 'svelte/reactivity'
  import { fade } from 'svelte/transition'

  // The group seeds its list through `flushSync` as it mounts; inside the layout's first flush that re-ran
  // effects reading Zero resources (which write on read) until Svelte gave up. Toasts raised before then wait.
  let mounted = $state(false)
  onMount(() => queueMicrotask(() => (mounted = true)))

  // Only a verdict gets a mark: a check when the write landed, a triangle when it did not.
  // `info` toasts are the undo snackbars, which prompt rather than report, so they stay plain
  // text and leave the Undo button as the only thing competing with the copy.
  //
  // The shades run the other way round than elsewhere because the pill is an inverse surface:
  // the bright tint sits on the dark (light mode) pill, the deep one on the light pill. Only
  // Skeleton's symmetric pairings (300-700, 400-600, …) exist as classes; an unbalanced pair
  // silently generates nothing and the icon falls back to the title's colour.
  // An action that waits (an Undo for a delete whose answer is on its way) keeps its toast open, pending, until it is done.
  const acting = new SvelteSet<string>()
  async function act(id: string, run: (() => unknown) | undefined) {
    acting.add(id)
    toaster.update(id, { duration: Number.POSITIVE_INFINITY })
    try {
      await run?.()
    } finally {
      acting.delete(id)
      toaster.dismiss(id)
    }
  }

  const marks = {
    error: { class: 'text-error-300-700', icon: 'alert-triangle' },
    success: { class: 'text-success-300-700', icon: 'check' },
    warning: { class: 'text-warning-300-700', icon: 'alert-triangle' },
  } as const
</script>

{#if mounted}
  <Toast.Group {toaster} class="z-100">
    {#snippet children(toast)}
      {@const mark = marks[toast.type as keyof typeof marks]}

      <!-- Inverse surface (light pill on the dark UI) so the snackbar reads as floating
         above the sheet rather than blending into it. -->
      <Toast
        {toast}
        class="card bg-surface-900-100 text-surface-100-900 mx-auto flex w-full max-w-sm items-center gap-3 py-2 pr-2 pl-4 shadow-2xl shadow-black/50"
      >
        {#if mark}
          <!-- Shape as well as colour, so success and failure are not told apart by hue alone. -->
          <Icon name={mark.icon} size={18} class="{mark.class} flex-none" />
        {/if}

        <!-- Wraps rather than truncates: every title here names the address or region it acted on,
           which is the part an ellipsis eats first. -->
        <Toast.Title class="min-w-0 flex-1 text-sm font-semibold wrap-break-word">{toast.title}</Toast.Title>

        {#if toast.action}
          {@const id = toast.id ?? ''}
          {@const busy = acting.has(id)}
          <Toast.ActionTrigger>
            {#snippet element(attributes)}
              <!-- zag's own click dismisses at once; this one dismisses once the action is done. -->
              <button
                {...attributes}
                class="btn btn-sm preset-filled-primary-500 grid flex-none font-semibold"
                onclick={() => act(id, toast.action?.onClick)}
                disabled={busy}
                aria-busy={busy}
              >
                <span class={['col-start-1 row-start-1', busy && 'invisible']}>{toast.action?.label}</span>
                {#if busy}
                  <span
                    class="col-start-1 row-start-1 place-self-center"
                    aria-hidden="true"
                    transition:fade={{ duration: motion() }}
                  >
                    <LoadingIndicator size={4} />
                  </span>
                {/if}
              </button>
            {/snippet}
          </Toast.ActionTrigger>

          <!-- Dead-zone between the action and dismiss so a mis-tap can't swap them. -->
          <div class="bg-surface-400-600 h-6 w-px flex-none" aria-hidden="true"></div>
        {/if}

        <Toast.CloseTrigger class="btn-icon btn-icon-sm hover:preset-tonal flex-none" aria-label={m.common_close()}>
          <Icon name="close" size={16} />
        </Toast.CloseTrigger>
      </Toast>
    {/snippet}
  </Toast.Group>
{/if}
