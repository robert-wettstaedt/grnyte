<script lang="ts">
  import RouteRow from '$lib/components/display/entity/EntityRow/RouteRow.svelte'
  import Icon from '$lib/components/display/visual/Icon/Icon.svelte'
  import QueryState from '$lib/components/feedback/QueryState/QueryState.svelte'
  import { gradeLabel } from '$lib/entities/guidebook/attributes/grade/scale/label'
  import type { RouteListItem } from '$lib/entities/guidebook/route/model/dto'
  import type { AscentType } from '$lib/entities/logbook/ascent/model/dto'
  import ShowMoreList from '$lib/entities/membership/user/profile/lists/ShowMoreList.svelte'
  import { entityHref } from '$lib/entities/ref/href'
  import { m } from '$lib/paraglide/messages'
  import type { QueryResource } from '$lib/sync/resource/resource.svelte'
  import { getGlobalState } from '$lib/ui/context/global.svelte'

  // A list of route rows (projects, first ascents, favorite routes) sharing the
  // expand-to-reveal "Show on map" / "Details" behaviour. Tapping a row expands it;
  // only one row is open at a time. Long lists collapse to `limit` with a show-more.
  interface Props {
    /** Per-route breadcrumb, e.g. "3 attempts". */
    crumbFor?: (route: RouteListItem) => string | string[] | undefined
    emptyText: string
    /** How many rows to show before "show more". */
    limit?: number
    /** When set, each row gets a remove button (favorites). */
    onRemove?: (route: RouteListItem) => void
    /** Route ids in display order; routes not (yet) synced are skipped. Defaults to the resource order. */
    order?: number[]
    resource: QueryResource<RouteListItem[]>
    /** The user’s ascent per route, for the row’s status glyph. */
    status?: Map<number, AscentType>
  }

  const { crumbFor, emptyText, limit = 6, onRemove, order, resource, status }: Props = $props()
  const global = getGlobalState()

  let activeId = $state<null | number>(null)

  function ordered(routes: RouteListItem[]): RouteListItem[] {
    if (order == null) {
      return routes
    }
    const byId = new Map(routes.map((route) => [route.id, route]))
    return order.map((id) => byId.get(id)).filter((route): route is RouteListItem => route != null)
  }
</script>

{#snippet routeRow(route: RouteListItem)}
  {#snippet removeAction()}
    <button
      type="button"
      class="btn-icon btn-icon-sm hover:preset-tonal-surface text-surface-500"
      aria-label={m.favorites_remove()}
      onclick={() => onRemove?.(route)}
    >
      <Icon name="close" size={18} />
    </button>
  {/snippet}

  <RouteRow
    {route}
    action={onRemove == null ? undefined : removeAction}
    active={activeId === route.id}
    crumbs={crumbFor?.(route)}
    detailsHref={entityHref('routes', route.id)}
    grade={gradeLabel(global.grades, global.gradingScale, route.gradeFk)}
    mapHref={entityHref('blocks', route.blockFk)}
    onclick={() => (activeId = activeId === route.id ? null : route.id)}
    status={status?.get(route.id)}
  />
{/snippet}

<QueryState {resource}>
  {#snippet ready(routes)}
    <ShowMoreList items={ordered(routes)} key={(route) => route.id} {limit} row={routeRow} />
  {/snippet}

  {#snippet empty()}
    <p class="text-surface-600-400 py-4 text-sm">{emptyText}</p>
  {/snippet}
</QueryState>
