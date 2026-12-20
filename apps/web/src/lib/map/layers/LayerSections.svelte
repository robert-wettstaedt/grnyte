<script lang="ts">
  import Icon from '$lib/components/display/visual/Icon/Icon.svelte'
  import { m } from '$lib/paraglide/messages'
  import type { LayerEntry } from '../base/types'

  interface Props {
    entries: LayerEntry[]
    onToggle: (key: string) => void
  }

  let { entries, onToggle }: Props = $props()

  const sections = $derived(
    [
      { entries: entries.filter((entry) => entry.inView), title: m.map_layersInView() },
      { entries: entries.filter((entry) => !entry.inView), title: m.map_layersOutOfView() },
    ].filter((section) => section.entries.length > 0),
  )

  const tileClass = (entry: LayerEntry) => {
    if (!entry.visible) return 'border-surface-500/30 border'
    return entry.inView ? 'preset-filled-primary-500' : 'preset-outlined-primary-500 text-primary-500'
  }
</script>

{#each sections as section (section.title)}
  <section class="mt-4">
    {#if sections.length > 1}
      <h3 class="text-surface-600-400 mb-2 px-1 text-xs font-bold tracking-wide uppercase">
        {section.title}
      </h3>
    {/if}
    <div class="grid grid-cols-[repeat(auto-fill,minmax(6.25rem,1fr))] justify-items-center gap-2">
      {#each section.entries as entry (entry.key)}
        <button
          type="button"
          aria-label={entry.label}
          aria-pressed={entry.visible}
          class="flex w-25 flex-col items-center justify-center gap-1"
          onclick={() => onToggle(entry.key)}
        >
          <div class={['flex h-25 w-25 items-center justify-center rounded-lg transition-colors', tileClass(entry)]}>
            <Icon name={entry.icon} size={60} class={['transition-colors', !entry.visible && 'text-surface-500/30']} />
          </div>
          <!-- A layer several regions name differently reads as "A / B", so the full text has
               to stay reachable where there is a pointer to hover with. -->
          <span
            class={['w-25 truncate text-xs transition-colors', entry.visible ? 'text-primary-500' : 'text-surface-500']}
            title={entry.label}
          >
            {entry.label}
          </span>
        </button>
      {/each}
    </div>
  </section>
{/each}
