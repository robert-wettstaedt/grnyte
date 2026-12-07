<script lang="ts">
  // Stands in for the map-backed field in jsdom: the two pin changes a form can make without a map.
  interface Props {
    estimated: boolean
    onEstimatedChange: (estimated: boolean) => void
    onRemove: () => void
  }

  const { estimated, onEstimatedChange, onRemove }: Props = $props()
</script>

<button onclick={onRemove} type="button">Remove pin</button>
<button onclick={() => onEstimatedChange(!estimated)} type="button">Toggle estimate</button>
