<script lang="ts">
  import { resolve } from '$app/paths'
  import AreaRow from '$lib/components/display/entity/EntityRow/AreaRow.svelte'
  import type { AreaDetail } from '$lib/entities/guidebook/area/model/dto'
  import { countRoutesByGrade } from '$lib/entities/guidebook/attributes/grade/chart/counts'
  import NotUploadedBadge from '$lib/entities/guidebook/file/upload/dropzone/NotUploadedBadge.svelte'
  import { areaRouteList } from '$lib/entities/guidebook/route/model/resources.svelte'
  import { summaryOf } from '$lib/sync/resource/resource.svelte'

  interface Props {
    area: AreaDetail
  }

  const { area }: Props = $props()

  // Every route beneath the area (the `areaId` filter matches descendants): the donut needs grades only.
  const routes = areaRouteList(() => ({ areaId: area.id }))

  const total = $derived(summaryOf(routes.phase, routes.data.length))
  const countByGrade = $derived(countRoutesByGrade(routes.data))
</script>

<!-- The donut draws from the sub-tree's routes on hand; an arriving zero stays blank. -->
{#snippet notUploaded()}
  <NotUploadedBadge />
{/snippet}

<AreaRow
  action={area.pending ? notUploaded : undefined}
  countByGrade={total != null ? countByGrade : undefined}
  description={area.description}
  href={resolve('/(app)/(shell)/(explore)/(map)/areas/[id]', { id: String(area.id) })}
  name={area.name}
  {total}
/>
