<!--
  One surface's pill. A status waits 250 ms to appear and anything lingers 200 ms on leaving, so a
  fast answer shows nothing and a dependent query does not make it blink.
-->
<script module lang="ts">
  import type { PillSurface as Surface } from '$lib/ui/connectivity/pill.svelte'
  import { SvelteSet } from 'svelte/reactivity'

  /** Every surface a host draws now: a screen-wide pill goes on the innermost one. */
  const drawn = new SvelteSet<Surface>()
</script>

<script lang="ts">
  import { m } from '$lib/paraglide/messages.js'
  import { uploadProgress } from '$lib/ui/connectivity/engine'
  import { isOnline } from '$lib/ui/connectivity/online.svelte'
  import type { PillContent, PillOffer, PillSurface } from '$lib/ui/connectivity/pill.svelte'
  import { untrack } from 'svelte'
  import type { ClassValue } from 'svelte/elements'
  import StatusPill from './StatusPill.svelte'

  interface Props {
    /** Where it floats over the surface; it takes no space. */
    class?: ClassValue
    /** Inline placement for a position known only at runtime (below a measured header). */
    style?: string
    surface: PillSurface
  }

  const { class: placement = 'sticky top-2 z-20 h-0', style, surface }: Props = $props()

  $effect(() => {
    drawn.add(surface)
    return () => drawn.delete(surface)
  })
  // The deepest; between surfaces side by side, the latest drawn.
  const innermost = $derived(
    [...drawn].reduce((top, other) => (other.depth >= top.depth ? other : top), surface) === surface,
  )

  // A long upload says how far it got, on the innermost surface; a short one would only flash.
  $effect(() =>
    surface.offer(() => {
      const progress = uploadProgress()
      if (!innermost || progress == null || progress.total < 3 || !isOnline()) return undefined
      return { kind: 'status', label: m.queued_uploading(progress) }
    }),
  )

  const SHOW_DELAY_MS = 250
  const HIDE_LINGER_MS = 200

  const wanted = $derived(surface.content)
  const wanting = $derived(wanted != null)
  let shown = $state<PillContent>()

  // The delay runs from nothing wanted to something wanted, whatever kinds hand over meanwhile; the
  // linger from something to nothing.
  $effect(() => {
    if (!wanting) {
      const timer = setTimeout(() => (shown = undefined), HIDE_LINGER_MS)
      return () => clearTimeout(timer)
    }
    if (untrack(() => shown) == null) {
      const timer = setTimeout(() => (shown = untrack(() => wanted)), SHOW_DELAY_MS)
      return () => clearTimeout(timer)
    }
  })

  // Once shown, it follows the live offer, so the linger keeps the latest label; a pressable face shows at once.
  $effect(() => {
    if (wanted != null && (untrack(() => shown) != null || wanted.kind === 'action' || wanted.kind === 'dismiss')) {
      shown = wanted
    }
  })

  // A withdrawn pressable face lingering on its way out does nothing when tapped.
  const current: PillContent | undefined = $derived.by(() => {
    if (wanted != null || shown == null) return shown
    if (shown.kind === 'action') return { ...shown, onclick: () => {} }
    if (shown.kind === 'dismiss') return { ...shown, ondismiss: () => {} }
    return shown
  })
  const content: PillOffer | undefined = $derived(
    current?.kind === 'syncing' ? { kind: 'status', label: m.common_syncing() } : current,
  )
</script>

<!-- Mounted from the start, since a live region inserted with its text is often not announced. -->
<p class="sr-only" role="status">{content?.kind === 'dismiss' ? content.announcement : (content?.label ?? '')}</p>

{#if content}
  <StatusPill class={placement} {content} {style} />
{/if}
