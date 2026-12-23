<script lang="ts">
  import type { Grade } from '$lib/entities/guidebook/attributes/grade/model/dto'
  import type { GradingScale } from '$lib/entities/membership/user/model/dto'
  import { m } from '$lib/paraglide/messages'
  import { rungSpans, scaleRungs } from '@grnyte/shared/entities/guidebook/grade/label'
  import { barHeight, rungCounts, rungOf } from '@grnyte/shared/entities/guidebook/grade/range'
  import { getGradeColor } from '@grnyte/shared/theme/colors'
  import { Slider } from '@skeletonlabs/skeleton-svelte'

  // The slider steps in rungs, not grades, so a V climber never sees "V3, V3" or a bound the label
  // lies about. `value` stays `[minIndex, maxIndex]` into `grades`; Filter.svelte puts those in the URL.
  interface Props {
    /** Grades ordered low → high; `value` is in this array's index space. */
    grades: Grade[]
    gradingScale: GradingScale
    /** Route counts keyed by grade id (`gradeFk`) for the histogram; undefined while withheld, which
     *  hides the bars but leaves the slider usable. */
    routeCountByGrade: Map<number, number> | undefined
    /** Selected `[minIndex, maxIndex]` into `grades`. */
    value: [number, number]
  }

  let { grades, gradingScale, routeCountByGrade, value = $bindable() }: Props = $props()

  const rungs = $derived(scaleRungs(grades, gradingScale))
  const spans = $derived(rungSpans(grades, rungs))

  // Read-only, so opening the panel and pressing Apply writes back the ids it read.
  const rungValue = $derived([rungOf(spans, value[0]), rungOf(spans, value[1])])

  const rangeLabel = (rung: number): string => rungs[rung]?.label ?? '—'

  const counts = $derived(rungCounts(grades, spans, routeCountByGrade))
  const maxCount = $derived(Math.max(0, ...counts))
</script>

<div class="flex flex-col gap-3">
  <div class="flex items-baseline justify-between">
    <span class="text-surface-600-400 text-xs font-bold tracking-wide uppercase">{m.filter_grade()}</span>
    <span class="text-surface-600-400 text-sm tabular-nums">
      {rangeLabel(rungValue[0])} – {rangeLabel(rungValue[1])}
    </span>
  </div>

  <div class="px-2">
    {#if maxCount > 0}
      <!-- Histogram: one bar per rung, so the bars stay aligned to the thumb stops. -->
      <div class="flex h-12 items-end justify-between" aria-hidden="true">
        <!-- Keyed on the id: two non-adjacent gaps share the empty glyph as a label, which would
             throw `each_key_duplicate`. -->
        {#each rungs as rung, index (rung.id)}
          {@const selected = index >= rungValue[0] && index <= rungValue[1]}
          <div
            class={['w-1 rounded-t-xs transition-opacity', !selected && 'opacity-30']}
            style="height: {barHeight(counts[index], maxCount)}%; background-color: {getGradeColor(rung.id)}"
          ></div>
        {/each}
      </div>
    {:else}
      <!-- The bars' box, held whenever no bars are drawn, so the slider does not jump. -->
      <div class="h-12" aria-hidden="true"></div>
    {/if}

    <Slider
      aria-label={[`${m.filter_grade()} min`, `${m.filter_grade()} max`]}
      disabled={routeCountByGrade != null && maxCount === 0}
      getAriaValueText={(details) => rangeLabel(details.value)}
      max={Math.max(0, rungs.length - 1)}
      min={0}
      onValueChange={(details) =>
        (value = [spans[details.value[0]]?.first ?? 0, spans[details.value[1]]?.last ?? grades.length - 1])}
      step={1}
      thumbAlignment="center"
      value={rungValue}
    >
      <!-- py-4, not py-2: the control is the drag target and needs 24px (WCAG 2.5.8). -->
      <Slider.Control class="relative flex items-center py-4">
        <Slider.Track class="bg-surface-300-700 relative h-1.5 w-full rounded-full">
          <Slider.Range class="bg-primary-500 h-full rounded-full" />
        </Slider.Track>

        <Slider.Thumb
          class="bg-primary-500 border-surface-50-950 size-4 rounded-full border-2 shadow focus-visible:outline-2"
          index={0}
        />
        <Slider.Thumb
          class="bg-primary-500 border-surface-50-950 size-4 rounded-full border-2 shadow focus-visible:outline-2"
          index={1}
        />
      </Slider.Control>
    </Slider>
  </div>
</div>
