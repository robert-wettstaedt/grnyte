<!-- Below the forecast screen's header: reads the page's forecast, asks for what is due and shows what there is. -->
<script lang="ts">
  import QueryState from '$lib/components/feedback/QueryState/QueryState.svelte'
  import OfflineNotice from '$lib/components/status/OfflineNotice.svelte'
  import { m } from '$lib/paraglide/messages'
  import { isOnline } from '$lib/ui/connectivity/online.svelte'
  import { getGlobalState } from '$lib/ui/context/global.svelte'
  import type { ForecastRefresh } from '../model/dto'
  import { forecastFor, forecastOff, forecastOn } from '../model/resources.svelte'
  import { askWhenDue } from '../write/ask.svelte'
  import ForecastDetail from './ForecastDetail.svelte'

  interface Props {
    id: number
    kind: ForecastRefresh['kind']
    regionFk: number
  }

  const { id, kind, regionFk }: Props = $props()

  const global = getGlobalState()
  const on = $derived(forecastOn(global.userRegions, regionFk))

  const forecast = forecastFor(
    () => kind,
    () => id,
  )
  const asking = askWhenDue(forecast, () => (on ? { detail: true, id, kind } : undefined))
  // Before the device has answered, what is missing may still come.
  const pending = $derived(asking.pending || (isOnline() && !forecast.answered))
  const waiting = $derived(!on || (asking.pending && forecast.phase.kind === 'answered' && forecast.phase.empty))
</script>

{#snippet note(text: string)}
  <p class="text-surface-600-400 py-8 text-center text-sm">{text}</p>
{/snippet}

{#if forecastOff(global.userRegions, regionFk)}
  {@render note(m.forecast_off())}
{:else}
  <QueryState forceState={waiting ? 'loading' : undefined} resource={forecast}>
    {#snippet empty()}
      {#if isOnline()}{@render note(m.forecast_none())}{:else}<OfflineNotice />{/if}
    {/snippet}
    {#snippet ready(data)}<ForecastDetail forecast={data} {pending} />{/snippet}
  </QueryState>
{/if}
