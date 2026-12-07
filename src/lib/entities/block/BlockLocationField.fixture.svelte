<script lang="ts">
  // Stands in for the map-backed field in jsdom: the two pin changes a form can make without a map.
  import type { Snippet } from 'svelte'

  interface Props {
    conflict?: { other: unknown }
    estimated: boolean
    note?: Snippet
    onEstimatedChange: (estimated: boolean) => void
    onRemove: () => void
  }

  const { conflict, estimated, note, onEstimatedChange, onRemove }: Props = $props()
</script>

{@render note?.()}
<!-- The ghost pin the map would draw: the side not shown. -->
<output aria-label="Other pin">{JSON.stringify(conflict?.other ?? null)}</output>

<button onclick={onRemove} type="button">Remove pin</button>
<button onclick={() => onEstimatedChange(!estimated)} type="button">Toggle estimate</button>
