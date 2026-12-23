<!-- One value of a forecast: a score on its band, or a number in the reader's units. Null is unavailable, never zero. -->
<script lang="ts">
  import { m } from '$lib/paraglide/messages'
  import ScorePill from '../pill/ScorePill.svelte'

  interface Props {
    format?: (value: number) => string
    /** For a score that stands on its own. */
    outOf?: boolean
    value: null | number
  }

  const { format, outOf, value }: Props = $props()
</script>

{#if value == null}
  <span class="text-surface-600-400" aria-hidden="true">–</span>
  <span class="sr-only">{m.forecast_unavailable()}</span>
{:else if format == null}
  <ScorePill {outOf} score={value} />
{:else}
  {format(value)}
{/if}
