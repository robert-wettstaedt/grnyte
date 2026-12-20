<script lang="ts">
  import Icon from '$lib/components/display/visual/Icon/Icon.svelte'
  import { ACTION_TOOL, ACTION_TOOL_LABEL } from '$lib/components/overlay/ActionBar.svelte'
  import { besideSheet } from '$lib/components/overlay/Modal/layout/placement'
  import Modal from '$lib/components/overlay/Modal/Modal.svelte'
  import { m } from '$lib/paraglide/messages'
  import type { Snippet } from 'svelte'

  interface Props {
    /** Menu body; receives a `close` callback to dismiss the sheet after an action. */
    children: Snippet<[close: () => void]>
    /** Subtitled "Manage" unless the reader can only report. */
    manage?: boolean
    /** Desktop: the map-sheet side panel (default), or a trigger-anchored popover for standalone pages. */
    panel?: boolean
    /** Sheet title, usually the entity name. */
    title: string
  }

  const { children, manage = true, panel = true, title }: Props = $props()

  let open = $state(false)
</script>

<!-- Only the panel needs a height cap of its own: it is positioned by hand, so nothing measures
     it. The popover leaves the cap to Modal, whose default is what Zag measured between the
     trigger and the viewport edge, and so is right on whichever side the menu flipped to. -->
<Modal
  backdrop
  bind:open
  {panel}
  panelClass={panel ? besideSheet : undefined}
  contentClass={panel ? 'max-h-[calc(100%-5rem)] w-80' : 'w-80'}
  subtitle={manage ? m.areas_manage() : undefined}
  {title}
>
  {#snippet trigger(props)}
    <button
      {...props}
      type="button"
      class={[props.class, ACTION_TOOL]}
      aria-label={m.common_more()}
      onclick={() => (open = !open)}
    >
      <!-- No tooltip: Modal already owns this trigger's wiring, and it would only repeat the label. -->
      <Icon name="more" size={19} />
      <span class={ACTION_TOOL_LABEL}>{m.common_more()}</span>
    </button>
  {/snippet}

  <div class="pb-2">
    {@render children(() => (open = false))}
  </div>
</Modal>
