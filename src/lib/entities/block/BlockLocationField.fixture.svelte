<script lang="ts">
  // Stands in for the map-backed field in jsdom: the two pin changes a form can make without a map.
  import type { ConflictView } from '$lib/forms/conflicts.svelte'
  import FieldConflict from '$lib/forms/fields/FieldConflict.svelte'

  interface Props {
    clash?: ConflictView
    conflict?: { other: unknown }
    estimated: boolean
    onEstimatedChange: (estimated: boolean) => void
    onRemove: () => void
  }

  const { clash, conflict, estimated, onEstimatedChange, onRemove }: Props = $props()
</script>

{#snippet label()}Location{/snippet}
{#if clash}<FieldConflict {label} view={clash} />{/if}
<!-- The ghost pin the map would draw: the side not shown. -->
<output aria-label="Other pin">{JSON.stringify(conflict?.other ?? null)}</output>

<button onclick={onRemove} type="button">Remove pin</button>
<button onclick={() => onEstimatedChange(!estimated)} type="button">Toggle estimate</button>
