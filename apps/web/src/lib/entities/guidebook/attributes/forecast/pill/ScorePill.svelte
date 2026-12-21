<!-- A CondiScore on its band's colour, as CondiCaster's own readers know it. -->
<script lang="ts">
  import { formatScore, scoreStyle } from './score'

  interface Props {
    /** Says what the score is out of, where it stands on its own. */
    outOf?: boolean
    score: number
  }

  const { outOf = false, score }: Props = $props()
</script>

<span
  class="inline-flex h-6.25 items-center rounded-full px-2.5 text-[11px] font-bold tabular-nums"
  style={scoreStyle(score)}
>
  {formatScore(score)}{#if outOf}<span class="font-medium">/5</span>{/if}
</span>
