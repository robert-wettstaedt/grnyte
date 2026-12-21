<!-- The line above a page's action buttons: where the entity is, if the page says so, and the forecast pill. -->
<script lang="ts">
  import GeolocationMeta from '$lib/entities/guidebook/attributes/geolocation/model/GeolocationMeta.svelte'
  import { getGlobalState } from '$lib/ui/context/global.svelte'
  import type { ComponentProps } from 'svelte'
  import type { ForecastRefresh } from '../model/dto'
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
  const on = $derived(global.userRegions.some((region) => region.regionFk === regionFk && region.settings.forecast))
</script>

{#snippet place()}
  {#if location != null}
    <GeolocationMeta {...location} />
  {/if}
{/snippet}

{#if on}
  <!-- As high as the pill from the first frame, so one that comes late, or never, moves nothing. -->
  <div class="mb-2 flex min-h-6.25 items-center gap-2 *:mb-0">
    {@render place()}
    <ForecastPill {id} {kind} />
  </div>
{:else}
  {@render place()}
{/if}
