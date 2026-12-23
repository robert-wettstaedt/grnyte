<!-- One value over the day: what falls or scores as bars, what runs on as a line. The picked hour is marked. -->
<script lang="ts">
  import { scoreStyle } from '../../pill/score'
  import type { ForecastHour } from '../../provider/schema'
  import { linePath, scaleOf } from './plot'

  interface Props {
    index: number
    name: Exclude<keyof ForecastHour, 'at'>
    /** How many hours of today have passed. */
    passed: number
    values: (null | number)[]
  }

  const { index, name, passed, values }: Props = $props()

  const share = $derived(scaleOf(name, values))
  const column = $derived(100 / values.length)
  const value = $derived(values[index])

  const bars = $derived(
    values.flatMap((bar, hour) => {
      // A score of 0 is a score; no rain is no bar.
      if (bar == null || (name === 'rain' && bar === 0)) return []
      const place = `left: calc(${hour * column}% + 1px); width: calc(${column}% - 2px); height: ${share(bar) * 100}%`
      return { hour, style: name === 'score' ? `${place}; ${scoreStyle(bar)}` : place }
    }),
  )
</script>

<div class="bg-surface-200-800 absolute inset-y-0" style:left="{index * column}%" style:width="{column}%"></div>
{#if name === 'score' || name === 'rain'}
  <div class="absolute inset-x-0 top-1.5 bottom-0">
    {#each bars as { hour, style } (hour)}
      <div class="bg-surface-600-400 absolute bottom-0 min-h-0.75 rounded-t-xs" {style}></div>
    {/each}
  </div>
{:else}
  <div class="absolute inset-x-0 top-2.5 bottom-2">
    <svg
      class="text-surface-600-400 absolute inset-0 size-full overflow-visible"
      preserveAspectRatio="none"
      viewBox="0 0 {values.length} 1"
    >
      <path
        d={linePath(values, share)}
        fill="none"
        stroke="currentColor"
        stroke-linecap="round"
        stroke-linejoin="round"
        stroke-width="2"
        vector-effect="non-scaling-stroke"
      />
    </svg>
    {#if value != null}
      <div
        class="bg-surface-950-50 absolute size-2 -translate-x-1/2 translate-y-1/2 rounded-full"
        style="left: {(index + 0.5) * column}%; bottom: {share(value) * 100}%"
      ></div>
    {/if}
  </div>
{/if}
<!-- What has passed today steps back behind what is still to come. -->
<div class="bg-surface-50-950/60 absolute inset-y-0 left-0" style:width="{passed * column}%"></div>
