<script lang="ts">
  import { page } from '$app/state'
  import { PUBLIC_APPLICATION_NAME } from '$env/static/public'
  import QueryState from '$lib/components/feedback/QueryState/QueryState.svelte'
  import { rowNid } from '$lib/entities/device/deviceId.svelte'
  import ForecastBody from '$lib/entities/guidebook/attributes/forecast/detail/ForecastBody.svelte'
  import { blockDetail } from '$lib/entities/guidebook/block/model/resources.svelte'
  import { entityHref } from '$lib/entities/ref/href'
  import { m } from '$lib/paraglide/messages.js'
  import SheetBack from '../../../../Modal/SheetBack.svelte'
  import { sheetState } from '../../../../Modal/sheetState.svelte'

  const blockId = $derived.by(rowNid('blocks', () => page.params.id))
  const block = blockDetail(() => blockId)

  $effect(() => {
    sheetState.title = m.forecast_title()
    sheetState.subtitle = block.data?.name ?? null
    sheetState.headerLeft = headerLeft
  })
</script>

<svelte:head>
  <title>{m.forecast_title()} – {block.data?.name ?? m.common_block()} – {PUBLIC_APPLICATION_NAME}</title>
</svelte:head>

{#snippet headerLeft()}
  <SheetBack to={entityHref('blocks', page.params.id!)} />
{/snippet}

<QueryState notFound={m.blocks_notFound()} resource={block}>
  {#snippet ready({ id, regionFk })}
    <ForecastBody {id} kind="block" {regionFk} />
  {/snippet}
</QueryState>
