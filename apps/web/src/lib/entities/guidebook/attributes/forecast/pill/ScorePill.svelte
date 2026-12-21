<!-- A CondiScore on its band's colour, as CondiCaster's own readers know it. A link where it leads somewhere. -->
<script lang="ts">
  import { m } from '$lib/paraglide/messages'
  import { getLocale } from '$lib/paraglide/runtime'
  import { scoreStyle } from './score'

  interface Props {
    href?: string
    score: number
  }

  const { href, score }: Props = $props()

  const shown = $derived(
    new Intl.NumberFormat(getLocale(), { maximumFractionDigits: 1, minimumFractionDigits: 1 }).format(score),
  )

  const pill = 'inline-flex h-6.25 items-center rounded-full px-2.5 font-mono text-[11px] font-bold tabular-nums'
</script>

{#if href != null}
  <!-- The pill is as low as the line it shares; the area around it takes the press too. -->
  <!-- eslint-disable svelte/no-navigation-without-resolve -- the caller resolves it -->
  <a
    aria-label={m.forecast_openScore({ score: shown })}
    class={[pill, 'relative after:absolute after:-inset-2']}
    {href}
    style={scoreStyle(score)}
  >
    {shown}
  </a>
  <!-- eslint-enable svelte/no-navigation-without-resolve -->
{:else}
  <span class={pill} style={scoreStyle(score)}>{shown}</span>
{/if}
