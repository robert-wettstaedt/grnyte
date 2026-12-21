<!-- A CondiCaster crag's forecast. Its name and explanation are the service's text: text nodes, never Markdown. -->
<script lang="ts">
  import { m } from '$lib/paraglide/messages'
  import { timeAgo } from '$lib/ui/i18n/ago.svelte'
  import type { Forecast } from '../model/dto'
  import DayCards from './DayCards.svelte'
  import HourChart from './hours/HourChart.svelte'
  import Reading from './Reading.svelte'
  import TodayNotes from './TodayNotes.svelte'

  interface Props {
    forecast: Forecast
    pending: boolean
  }

  const { forecast, pending }: Props = $props()

  const uid = $props.id()

  const today = $derived(forecast.days.find(({ date }) => date === forecast.today))
</script>

<div class="flex flex-col gap-5">
  <div class="flex items-center justify-between gap-3">
    <div class="min-w-0">
      <h2 class="font-bold wrap-anywhere">{forecast.crag}</h2>
      <p class="text-surface-600-400 text-xs">{m.forecast_crag()}</p>
    </div>
    {#if forecast.current != null}
      <div class="flex flex-none items-center gap-2 text-sm">
        <span class="text-surface-600-400">{m.forecast_now()}</span>
        <Reading outOf value={forecast.current.score} />
      </div>
    {/if}
  </div>

  <!-- The hours first: they are the part a page's pill brought along, so the days arrive below them. -->
  {#if forecast.hours.length > 0 || pending}
    <section class="flex flex-col gap-2">
      <h3 id="{uid}-hours" class="text-surface-600-400 text-xs font-bold tracking-wider uppercase">
        {m.forecast_hours()}
      </h3>
      {#if forecast.hours.length > 0}
        <HourChart
          current={forecast.current}
          hours={forecast.hours}
          labelledby="{uid}-hours"
          timezone={forecast.timezone}
        />
      {:else}
        <div class="skeleton-hold" aria-hidden="true">
          <div class="bg-surface-200-800 h-82.5 animate-pulse rounded-xl"></div>
        </div>
      {/if}
    </section>
  {/if}

  {#if forecast.days.length > 0 || pending}
    <section class="flex flex-col gap-2" aria-labelledby="{uid}-days">
      <h3 id="{uid}-days" class="text-surface-600-400 text-xs font-bold tracking-wider uppercase">
        {m.forecast_days()}
      </h3>
      <DayCards days={forecast.days} {pending} today={forecast.today} />
      {#if today != null}
        <TodayNotes timezone={forecast.timezone} {today} />
      {:else if pending}
        <!-- As high as the sun and a line of explanation. -->
        <div class="h-11"></div>
      {/if}
    </section>
  {/if}

  <footer class="text-surface-600-400 flex flex-col gap-1 text-xs">
    {#if forecast.hoursFetchedAt != null}
      <p>{m.forecast_hoursUpdated({ ago: timeAgo(forecast.hoursFetchedAt) })}</p>
    {/if}
    {#if forecast.daysFetchedAt != null}
      <p>{m.forecast_daysUpdated({ ago: timeAgo(forecast.daysFetchedAt) })}</p>
    {/if}
    <p>
      <a class="anchor" href="https://condicaster.wtf" rel="noopener noreferrer" target="_blank">
        {m.forecast_attribution()}
      </a>
      · {m.forecast_estimates()}
    </p>
  </footer>
</div>
