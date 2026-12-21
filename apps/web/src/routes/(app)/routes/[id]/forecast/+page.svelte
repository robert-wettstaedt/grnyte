<script lang="ts">
  import { page } from '$app/state'
  import { PUBLIC_APPLICATION_NAME } from '$env/static/public'
  import QueryState from '$lib/components/feedback/QueryState/QueryState.svelte'
  import SkeletonText from '$lib/components/feedback/Skeleton/SkeletonText.svelte'
  import PageHeader from '$lib/components/shell/page/PageHeader.svelte'
  import { rowNid } from '$lib/entities/device/deviceId.svelte'
  import ForecastBody from '$lib/entities/guidebook/attributes/forecast/detail/ForecastBody.svelte'
  import { routeDetail } from '$lib/entities/guidebook/route/model/resources.svelte'
  import { entityHref } from '$lib/entities/ref/href'
  import { m } from '$lib/paraglide/messages'
  import { back } from '$lib/ui/navigation/navigation.svelte'
  import { expectingMore } from '@grnyte/shared/sync/phase'

  const routeId = $derived.by(rowNid('routes', () => page.params.id))
  const route = routeDetail(() => routeId)
</script>

<svelte:head>
  <title>{m.forecast_title()} – {route.data?.name ?? m.common_route()} – {PUBLIC_APPLICATION_NAME}</title>
</svelte:head>

<!-- The header renders in every state; its first line is held while the route loads. -->
<div class="flex min-h-full w-full flex-col">
  <PageHeader onback={() => back(entityHref('routes', page.params.id!))}>
    <div class="flex min-w-0 flex-1 flex-col">
      <span class="text-surface-600-400 truncate text-xs">
        {#if route.data == null && expectingMore(route.phase)}<SkeletonText />{:else}{route.data?.name}{/if}
      </span>
      <span class="text-base font-bold">{m.forecast_title()}</span>
    </div>
  </PageHeader>

  <div class="mx-auto flex w-full max-w-screen-sm flex-col px-4 py-4">
    <QueryState notFound={m.routes_notFound()} resource={route}>
      {#snippet ready({ id, regionFk })}
        <ForecastBody {id} kind="route" {regionFk} />
      {/snippet}
    </QueryState>
  </div>
</div>
