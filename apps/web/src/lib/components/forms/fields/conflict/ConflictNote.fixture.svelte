<script lang="ts">
  // A caller that drops the conflict once Mine is picked, sliding its inset out as TopoRouteCard does.
  import type { ConflictSide, ConflictView } from '$lib/components/forms/seed/conflicts.svelte'
  import { slide } from 'svelte/transition'
  import ConflictNote from './ConflictNote.svelte'

  const { side }: { side: ConflictSide } = $props()
  // svelte-ignore state_referenced_locally
  let view = $state<ConflictView | undefined>({
    at: null,
    by: 4,
    offline: false,
    other: '',
    pick: (picked: ConflictSide) => {
      if (picked === 'mine') view = undefined
    },
    side,
    theirsReady: true,
    typed: () => {},
  } as never)
</script>

{#snippet label()}Line{/snippet}
{#if view}
  <div transition:slide={{ duration: 150 }}>
    <ConflictNote author={{ id: 4, name: 'admin' }} {label} {view} you={false} />
  </div>
{/if}
