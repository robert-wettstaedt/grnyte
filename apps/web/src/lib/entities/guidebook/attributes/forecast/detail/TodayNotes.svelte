<!-- What the service says about today beyond its card: sunrise and sunset at the crag, and its explanation. -->
<script lang="ts">
  import { m } from '$lib/paraglide/messages'
  import { getLocale } from '$lib/paraglide/runtime'
  import type { ForecastDay } from '../provider/schema'

  interface Props {
    timezone: string
    today: ForecastDay
  }

  const { timezone, today }: Props = $props()

  const clock = $derived(new Intl.DateTimeFormat(getLocale(), { timeStyle: 'short', timeZone: timezone }))
</script>

{#if today.sunrise != null || today.sunset != null}
  <p class="text-surface-600-400 flex flex-wrap gap-x-3 text-xs">
    {#if today.sunrise != null}<span>
        {m.forecast_sunrise({ time: clock.format(new Date(today.sunrise)) })}
      </span>{/if}
    {#if today.sunset != null}<span>
        {m.forecast_sunset({ time: clock.format(new Date(today.sunset)) })}
      </span>{/if}
  </p>
{/if}
{#if today.explanation != null}
  <p class="text-sm wrap-anywhere whitespace-pre-line">{today.explanation}</p>
{/if}
