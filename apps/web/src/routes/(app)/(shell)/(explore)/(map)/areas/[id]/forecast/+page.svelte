<script lang="ts">
  import { page } from '$app/state'
  import { PUBLIC_APPLICATION_NAME } from '$env/static/public'
  import QueryState from '$lib/components/feedback/QueryState/QueryState.svelte'
  import { rowNid } from '$lib/entities/device/deviceId.svelte'
  import { areaDetail } from '$lib/entities/guidebook/area/model/resources.svelte'
  import ForecastBody from '$lib/entities/guidebook/attributes/forecast/detail/ForecastBody.svelte'
  import { entityHref } from '$lib/entities/ref/href'
  import { m } from '$lib/paraglide/messages.js'
  import SheetBack from '../../../../Modal/SheetBack.svelte'
  import { sheetState } from '../../../../Modal/sheetState.svelte'

  const areaId = $derived.by(rowNid('areas', () => page.params.id))
  const area = areaDetail(() => areaId)

  $effect(() => {
    sheetState.title = m.forecast_title()
    sheetState.subtitle = area.data?.name ?? null
    sheetState.headerLeft = headerLeft
  })
</script>

<svelte:head>
  <title>{m.forecast_title()} – {area.data?.name ?? m.common_area()} – {PUBLIC_APPLICATION_NAME}</title>
</svelte:head>

{#snippet headerLeft()}
  <SheetBack to={entityHref('areas', page.params.id!)} />
{/snippet}

<QueryState notFound={m.areas_notFound()} resource={area}>
  {#snippet ready({ id, regionFk })}
    <ForecastBody {id} kind="area" {regionFk} />
  {/snippet}
</QueryState>
