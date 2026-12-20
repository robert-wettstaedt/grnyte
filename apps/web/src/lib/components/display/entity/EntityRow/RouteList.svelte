<script lang="ts">
  import { resolve } from '$app/paths'
  import { gradeLabel } from '$lib/entities/guidebook/attributes/grade/scale/label'
  import Selectable from '$lib/entities/guidebook/merge/picker/Selectable.svelte'
  import type { Selection } from '$lib/entities/guidebook/merge/picker/selection.svelte'
  import type { AscentType } from '$lib/entities/logbook/ascent/model/dto'
  import { getGlobalState } from '$lib/ui/context/global.svelte'
  import type { ComponentProps, Snippet } from 'svelte'
  import RouteRow from './RouteRow.svelte'

  /** What a row needs, plus the id this list keys and links on. */
  type RouteListEntry = ComponentProps<typeof RouteRow>['route'] & { id: number }

  interface Props {
    /** Rendered after the rows, inside the same nav (an infinite-scroll sentinel). */
    children?: Snippet
    /** Routes outside the active route filter, drawn receded (absent with no filter). */
    dimmed?: (routeId: number) => boolean
    /** Already ordered and already filtered: this only renders. */
    routes: RouteListEntry[]
    /** Select mode, where a row ticks instead of opening. */
    selection?: Selection
    /** The user's logged ascent state per route id: `userAscentStatus` satisfies it. */
    status?: { get(routeId: number): AscentType | undefined }
  }

  let { children, dimmed, routes, selection, status }: Props = $props()

  const global = getGlobalState()
</script>

<!-- The route list every surface shows: same order of props, same grade scale, same href, so a
     route reads identically on a block, an area and a profile. -->
<nav class="flex flex-col gap-1.5">
  {#each routes as route (route.id)}
    <Selectable id={route.id} label={route.name} {selection}>
      <RouteRow
        {route}
        dimmed={dimmed?.(route.id)}
        grade={gradeLabel(global.grades, global.gradingScale, route.gradeFk)}
        status={status?.get(route.id)}
        href={resolve('/(app)/routes/[id]', { id: String(route.id) })}
      />
    </Selectable>
  {/each}

  {@render children?.()}
</nav>
