<script lang="ts">
  import Dialog from '../Dialog.svelte'
  import Modal from './Modal.svelte'

  // A confirm step out on the page, one there that is not modal, one in a sheet, and one in a sheet opened from that sheet.
  let sheet = $state(false)
  let nested = $state(false)
  let plain = $state(false)
</script>

{#snippet step(name: string, modal?: boolean)}
  <Dialog {...modal != null && { modal }} onsave={() => {}} saveText="Confirm {name}" title="Step {name}">
    {#snippet trigger(props)}
      <button {...props} type="button">Delete {name}</button>
    {/snippet}

    {#snippet content()}
      Sure about {name}?
    {/snippet}
  </Dialog>
{/snippet}

{@render step('page')}
{@render step('free', false)}

<Modal bind:open={sheet} backdrop title="Sheet">
  {#snippet trigger(props)}
    <button {...props} onclick={() => (sheet = true)} type="button">Open sheet</button>
  {/snippet}

  {@render step('sheet')}

  <Modal bind:open={nested} backdrop title="Nested">
    {#snippet trigger(props)}
      <button {...props} onclick={() => (nested = true)} type="button">Open nested</button>
    {/snippet}

    {@render step('nested')}
  </Modal>

  <!-- Without a scrim, as the media viewer's playback speed. -->
  <Modal bind:open={plain} title="Plain">
    {#snippet trigger(props)}
      <button {...props} onclick={() => (plain = true)} type="button">Open plain</button>
    {/snippet}
  </Modal>
</Modal>
