<!-- A card for today and each day after it that the forecast holds; those on their way hold their place. -->
<script lang="ts">
  import { m } from '$lib/paraglide/messages'
  import { getLocale } from '$lib/paraglide/runtime'
  import { formatCelsius } from '$lib/ui/i18n/units.svelte'
  import { cardDays, type Forecast } from '../model/dto'
  import Reading from './Reading.svelte'

  interface Props {
    days: Forecast['days']
    pending: boolean
    today: string
  }

  const { days, pending, today }: Props = $props()

  // The date alone names the crag's day, so it reads in UTC.
  const weekday = $derived(new Intl.DateTimeFormat(getLocale(), { timeZone: 'UTC', weekday: 'short' }))
</script>

<ul class="grid grid-cols-3 gap-2">
  {#each days as day (day.date)}
    <li
      class="border-surface-200-800 bg-surface-50-950 flex min-h-28 flex-col items-center justify-between gap-1 rounded-xl border p-2.5 text-sm"
    >
      <span class="font-semibold">{day.date === today ? m.forecast_today() : weekday.format(new Date(day.date))}</span>
      <Reading value={day.score} />
      <!-- One above the other: beside a missing high, a negative low reads as a double minus. -->
      <span class="flex flex-col items-center text-xs">
        <span>
          <span class="sr-only">{m.forecast_high()}</span>
          <Reading format={formatCelsius} value={day.high} />
        </span>
        <span class="text-surface-600-400">
          <span class="sr-only">{m.forecast_low()}</span>
          <Reading format={formatCelsius} value={day.low} />
        </span>
      </span>
    </li>
  {/each}
  {#if pending}
    {#each { length: cardDays(today).length - days.length }, i (i)}
      <li class="skeleton-hold" aria-hidden="true">
        <div class="bg-surface-200-800 h-28 animate-pulse rounded-xl"></div>
      </li>
    {/each}
  {/if}
</ul>
