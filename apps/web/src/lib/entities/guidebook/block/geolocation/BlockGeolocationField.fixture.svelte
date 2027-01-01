<script lang="ts">
  import FieldConflict from '$lib/components/forms/fields/conflict/FieldConflict.svelte'
  // Stands in for the map-backed field in jsdom: the two pin changes a form can make without a map.
  import type { ConflictView } from '$lib/components/forms/seed/conflicts.svelte'

  interface Props {
    conflict?: { other: unknown }
    conflictView?: ConflictView
    estimated: boolean
    onEstimatedChange: (estimated: boolean) => void
    onPickLocation: () => void
    onRemove: () => void
  }

  const { conflict, conflictView, estimated, onEstimatedChange, onPickLocation, onRemove }: Props = $props()
</script>

{#snippet label()}Location{/snippet}
{#if conflictView}<FieldConflict {label} view={conflictView} />{/if}
<!-- The ghost pin the map would draw: the side not shown. -->
<output aria-label="Other pin">{JSON.stringify(conflict?.other ?? null)}</output>

<button onclick={onPickLocation} type="button">Pick location</button>
<button onclick={onRemove} type="button">Remove pin</button>
<button onclick={() => onEstimatedChange(!estimated)} type="button">Toggle estimate</button>
