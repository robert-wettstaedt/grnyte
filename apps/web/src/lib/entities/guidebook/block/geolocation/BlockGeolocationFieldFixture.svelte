<script lang="ts">
  import type { MapData } from '$lib/map/base/types'
  import BlockGeolocationField from './BlockGeolocationField.svelte'

  const { changes }: { changes: boolean[] } = $props()
  let estimated = $state(true)
</script>

<BlockGeolocationField
  {estimated}
  locating={false}
  location={{ lat: 49.1, long: 12.1 }}
  mapData={{ blocks: [] } as unknown as MapData}
  onEstimatedChange={(value) => {
    changes.push(value)
    estimated = value
  }}
  onPickLocation={() => {}}
  onRemove={() => {}}
  onUseCurrentLocation={() => {}}
/>
