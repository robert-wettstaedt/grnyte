<!-- The running hour's score at the page's CondiCaster crag. Asks for it when it is due, and holds its place meanwhile. -->
<script lang="ts">
  import { entityHref } from '$lib/entities/ref/href'
  import type { ForecastRefresh } from '../model/dto'
  import { forecastFor } from '../model/resources.svelte'
  import { askWhenDue } from '../write/ask.svelte'
  import ScorePill from './ScorePill.svelte'

  interface Props {
    id: number
    kind: ForecastRefresh['kind']
  }

  const { id, kind }: Props = $props()

  const forecast = forecastFor(
    () => kind,
    () => id,
  )
  const asking = askWhenDue(forecast, () => ({ detail: false, id, kind }))
  const score = $derived(forecast.data.current?.score)
</script>

{#if score != null}
  <ScorePill href={`${entityHref(`${kind}s`, id)}/forecast`} {score} />
{:else if asking.pending}
  <span class="skeleton-hold">
    <span class="bg-surface-200-800 block h-6.25 w-10 animate-pulse rounded-full"></span>
  </span>
{/if}
