<script lang="ts">
  import Icon from '$lib/components/display/visual/Icon/Icon.svelte'
  import LoadingIndicator from '$lib/components/feedback/states/LoadingIndicator.svelte'
  import { ACTION_TOOL, ACTION_TOOL_LABEL } from '$lib/components/overlay/ActionBar.svelte'
  import KbdTooltip from '$lib/components/overlay/KbdTooltip.svelte'
  import { m } from '$lib/paraglide/messages'

  /** Presentational: state comes from `createSaveState`, so the action rows render without Zero. */
  interface Props {
    /** Savers including the signed-in user. Hidden at 0; shown, it widens the tool past the others. */
    count?: number
    ontoggle: () => void
    pending?: boolean
    saved?: boolean
  }

  const { count = 0, ontoggle, pending = false, saved = false }: Props = $props()

  // The tooltip says what a press does, so it flips with state.
  const action = $derived(
    count > 0
      ? saved
        ? m.favorites_removeWithCount({ count })
        : m.favorites_addWithCount({ count })
      : saved
        ? m.favorites_remove()
        : m.favorites_add(),
  )

  // The accessible name stays put: `aria-pressed` carries the state, and flipping both announces it twice.
  const name = $derived(count > 0 ? m.favorites_labelWithCount({ count }) : m.favorites_label())
</script>

<KbdTooltip label={action}>
  {#snippet trigger(attributes)}
    <button
      {...attributes}
      aria-label={name}
      aria-pressed={saved}
      class={[ACTION_TOOL, saved && 'preset-tonal-primary']}
      disabled={pending}
      onclick={ontoggle}
      type="button"
    >
      <span class="flex items-center gap-1">
        {#if pending}
          <LoadingIndicator size="19px" />
        {:else}
          <Icon name="bookmark" fill={saved ? 'currentColor' : 'none'} size={19} />
        {/if}

        {#if count > 0}
          <span aria-hidden="true" class="text-[11px] leading-none font-bold tabular-nums">
            {count > 99 ? '99+' : count}
          </span>
        {/if}
      </span>

      <span class={ACTION_TOOL_LABEL}>{m.favorites_label()}</span>
    </button>
  {/snippet}
</KbdTooltip>
