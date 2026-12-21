<!-- Leads to the page's forecast, with the running hour's score where there is one. Asks for it when it is due, and holds its place meanwhile. -->
<script lang="ts">
  import Icon from '$lib/components/display/visual/Icon/Icon.svelte'
  import { entityHref } from '$lib/entities/ref/href'
  import { m } from '$lib/paraglide/messages'
  import type { ForecastRefresh } from '../model/dto'
  import { forecastFor } from '../model/resources.svelte'
  import { askWhenDue } from '../write/ask.svelte'
  import { formatScore } from './score'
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
  const score = $derived(forecast.data.current?.score)
  const asking = askWhenDue(forecast, () => ({ detail: false, id, kind }))
</script>

{#if forecast.data.current != null}
  <!-- The line is lower than a finger: the area around the link takes the press too. -->
  <!-- eslint-disable svelte/no-navigation-without-resolve -- entityHref resolves it -->
  <a
    aria-label={score == null ? m.forecast_openNoScore() : m.forecast_openScore({ score: formatScore(score) })}
    class="text-surface-600-400 hover:text-surface-950-50 relative flex flex-none items-center gap-1.5 text-[11px] font-semibold transition-colors after:absolute after:-inset-2"
    href={`${entityHref(`${kind}s`, id)}/forecast`}
  >
    <span class="flex items-center gap-1">
      <Icon name="cloud" size={12} class="shrink-0" />
      {m.forecast_title()}
    </span>
    {#if score != null}<ScorePill outOf {score} />{/if}
    <Icon name="chevron-right" size={12} class="shrink-0" />
  </a>
  <!-- eslint-enable svelte/no-navigation-without-resolve -->
{:else if asking.pending}
  <span class="skeleton-hold">
    <span class="bg-surface-200-800 block h-6.25 w-34 animate-pulse rounded-full"></span>
  </span>
{/if}
