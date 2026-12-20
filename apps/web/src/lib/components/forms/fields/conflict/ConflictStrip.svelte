<script lang="ts">
  import Icon from '$lib/components/display/visual/Icon/Icon.svelte'
  import type { Conflicts } from '$lib/components/forms/seed/conflicts.svelte'
  import { m } from '$lib/paraglide/messages'
  import { motion } from '$lib/ui/context/motion.svelte'
  import { slide } from 'svelte/transition'

  // Counts the fields someone else changed meanwhile, above the form's fields (design D8).
  const { conflicts }: { conflicts?: Conflicts } = $props()

  const count = $derived(conflicts?.list.length ?? 0)
  const offline = $derived(conflicts?.list.some((conflict) => conflict.offline) ?? false)
  // The topo editor's conflicts are lines, picked by selecting one.
  const lines = $derived(conflicts?.list.some((conflict) => conflict.line != null) ?? false)
  const text = $derived.by(() => {
    if (lines)
      return offline ? m.queued_conflictLineCountOffline({ count }) : m.queued_conflictLineCountEditing({ count })
    return offline ? m.queued_conflictCountOffline({ count }) : m.queued_conflictCountEditing({ count })
  })
  const duration = $derived(motion(150))
</script>

{#if count > 0}
  <p
    class="bg-warning-100-900 text-warning-950-50 flex items-start gap-2 rounded-xl px-4 py-3 text-sm"
    role="status"
    transition:slide={{ duration }}
  >
    <span class="mt-0.5 flex-none"><Icon name="info" size={14} /></span>
    {text}
  </p>
{/if}
