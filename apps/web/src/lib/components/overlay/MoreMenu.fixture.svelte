<script lang="ts">
  import { tick } from 'svelte'
  import Dialog from './Dialog.svelte'
  import MoreMenu from './MoreMenu.svelte'

  // One row closes the menu and opens a confirm step, as deleting an area does. The other shows its own
  // step inside the menu once expanded, as an ascent in a day's panel does.
  interface Props {
    panel: boolean
  }

  const { panel }: Props = $props()

  let details = $state(false)
  let open = $state(false)
</script>

<main>
  <MoreMenu {panel} title="Area">
    {#snippet children(close)}
      <button
        onclick={async () => {
          close()
          await tick()
          open = true
        }}
        type="button"
      >
        Delete area
      </button>

      <button onclick={() => (details = true)} type="button">Details</button>
      {#if details}
        <Dialog onsave={() => {}} title="Remove photo">
          {#snippet trigger(props)}
            <button {...props} type="button">Remove photo</button>
          {/snippet}
        </Dialog>
      {/if}
    {/snippet}
  </MoreMenu>
</main>

<Dialog {open} onOpenChange={(details) => (open = details.open)} onsave={() => {}} title="Delete area" />
