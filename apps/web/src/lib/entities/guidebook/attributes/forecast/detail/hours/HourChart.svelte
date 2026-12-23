<!-- Today by the hour at the crag: the whole day at a glance, and the values of one hour, the running one until
     another is picked. -->
<script lang="ts">
  import { m } from '$lib/paraglide/messages'
  import { getLocale } from '$lib/paraglide/runtime'
  import { formatCelsius, formatHumidity, formatRain, formatWind } from '$lib/ui/i18n/units.svelte'
  import type { Forecast } from '../../model/dto'
  import { formatScore } from '../../pill/score'
  import Reading from '../Reading.svelte'
  import HourPlot from './HourPlot.svelte'

  interface Props {
    current: Forecast['current']
    hours: Forecast['hours']
    labelledby: string
    timezone: string
  }

  const { current, hours, labelledby, timezone }: Props = $props()

  const ROWS = [
    { format: undefined, key: 'score', label: m.forecast_score },
    { format: formatCelsius, key: 'temperature', label: m.forecast_temperature },
    { format: formatHumidity, key: 'humidity', label: m.forecast_humidity },
    { format: formatRain, key: 'rain', label: m.forecast_rain },
    { format: formatWind, key: 'wind', label: m.forecast_wind },
  ] as const

  const hourOf = $derived(new Intl.DateTimeFormat(getLocale(), { hour: 'numeric', timeZone: timezone }))
  const clockHour = $derived(new Intl.DateTimeFormat('en', { hour: 'numeric', hourCycle: 'h23', timeZone: timezone }))

  const running = $derived(hours.findIndex(({ at }) => at === current?.at))
  let picked = $state<number>()
  const index = $derived(Math.min(picked ?? Math.max(running, 0), hours.length - 1))
  const shown = $derived(hours[index])

  const spoken = $derived(
    [
      hourOf.format(new Date(shown.at)),
      ...ROWS.map(({ format = formatScore, key, label }) => {
        const value = shown[key]
        return `${label()} ${value == null ? m.forecast_unavailable() : format(value)}`
      }),
    ].join(', '),
  )

  function pick(event: PointerEvent & { currentTarget: HTMLElement }) {
    if (event.type === 'pointermove' && event.pointerType !== 'mouse' && event.buttons === 0) return
    const { left, width } = event.currentTarget.getBoundingClientRect()
    picked = Math.max(0, Math.min(hours.length - 1, Math.floor(((event.clientX - left) / width) * hours.length)))
  }
</script>

<div
  class="border-surface-200-800 bg-surface-50-950 grid grid-cols-[5.75rem_1fr] gap-x-2 rounded-xl border p-3 text-xs select-none"
  aria-labelledby={labelledby}
  role="group"
>
  <p class="col-span-2 row-start-1 pb-2 text-sm font-semibold">
    {hourOf.format(new Date(shown.at))}
    {#if index === running}<span class="text-surface-600-400 font-normal">· {m.forecast_now()}</span>{/if}
  </p>

  {#each ROWS as { format, key, label }, i (key)}
    <div class="col-start-1 flex flex-col justify-center" style:grid-row={i + 2}>
      <span class="text-surface-600-400 text-[11px]">{label()}</span>
      <span class="font-semibold tabular-nums"><Reading {format} value={shown[key]} /></span>
    </div>
    <div
      class={['border-surface-200-800 relative col-start-2 border-b', key === 'score' ? 'h-20' : 'h-11']}
      style:grid-row={i + 2}
      aria-hidden="true"
    >
      <HourPlot name={key} {index} passed={Math.max(running, 0)} values={hours.map((hour) => hour[key])} />
    </div>
  {/each}

  <div class="text-surface-600-400 relative col-start-2 row-start-7 h-5 text-[10px] tabular-nums" aria-hidden="true">
    {#each hours as { at }, hour (at)}
      {#if Number(clockHour.format(new Date(at))) % 6 === 0}
        <span
          class="absolute top-1.5 -translate-x-1/2 whitespace-nowrap"
          style:left="{((hour + 0.5) / hours.length) * 100}%"
        >
          {hourOf.format(new Date(at))}
        </span>
      {/if}
    {/each}
  </div>

  <!-- Over the plots. The pointer picks here, since iOS moves a range input only by its thumb; keys use the input. -->
  <div
    class="has-[:focus-visible]:outline-primary-500 relative col-start-2 row-start-2 row-end-7 cursor-crosshair touch-pan-y rounded-sm outline-offset-2 has-[:focus-visible]:outline-2"
    role="presentation"
    onpointerdown={pick}
    onpointerleave={(event) => event.pointerType === 'mouse' && (picked = undefined)}
    onpointermove={pick}
  >
    <input
      type="range"
      class="pointer-events-none absolute inset-0 size-full opacity-0"
      aria-labelledby={labelledby}
      aria-valuetext={spoken}
      max={hours.length - 1}
      min="0"
      oninput={(event) => (picked = event.currentTarget.valueAsNumber)}
      value={index}
    />
  </div>
</div>
