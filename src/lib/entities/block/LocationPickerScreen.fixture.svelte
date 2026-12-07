<script lang="ts">
  // Stands in for the map picker in jsdom: Done commits one fixed spot.
  interface Props {
    onDone: (coords: { lat: number; long: number }) => void
  }

  const { onDone }: Props = $props()
</script>

<button onclick={() => onDone({ lat: 49.3, long: 11.7 })} type="button">Done</button>
