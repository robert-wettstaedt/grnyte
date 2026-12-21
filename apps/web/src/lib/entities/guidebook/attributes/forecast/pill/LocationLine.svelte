<!-- The line above a page's action buttons: where the entity is, if the page says so, and the forecast pill. -->
<script lang="ts">
  import GeolocationMeta from '$lib/entities/guidebook/attributes/geolocation/model/GeolocationMeta.svelte'
  import { getGlobalState } from '$lib/ui/context/global.svelte'
  import type { ComponentProps } from 'svelte'
  import type { ForecastRefresh } from '../model/dto'
  import { forecastOn } from '../model/resources.svelte'
  import ForecastPill from './ForecastPill.svelte'

  interface Props {
    id: number
    kind: ForecastRefresh['kind']
    /** Absent on a page without a location status. */
    location?: ComponentProps<typeof GeolocationMeta> | undefined
    regionFk: number
  }

  const { id, kind, location, regionFk }: Props = $props()

  const global = getGlobalState()
  const on = $derived(forecastOn(global.userRegions, regionFk))
</script>

{#snippet place()}
  {#if location != null}
    <GeolocationMeta {...location} />
  {/if}
{/snippet}

{#if on}
  <!-- Beside a distance, but below the longer notes on a pin that is not set: a phone has no room for both. -->
  <div
    class={[
      'mb-2 flex *:mb-0',
      location == null || location.pin === 'set' ? 'items-center gap-4' : 'flex-col items-start gap-1',
    ]}
  >
    {@render place()}
    <!-- As high as the pill from the first frame, so one that comes late, or never, moves nothing. -->
    <div class="flex min-h-6.25 items-center"><ForecastPill {id} {kind} /></div>
  </div>
{:else}
  {@render place()}
{/if}
