<!-- The viewer opened from a sheet, and from the page: what it stacks above and gives focus back to. -->
<script lang="ts">
  import Modal from '$lib/components/overlay/Modal/Modal.svelte'
  import type { MediaFile } from '$lib/entities/guidebook/file/model/dto'
  import MediaLightbox from './MediaLightbox.svelte'

  interface Props {
    /** The viewer is rendered in the sheet's body, as a block's log does, instead of beside the sheet. */
    inside?: boolean
    items: MediaFile[]
    open: (id: string) => void
  }

  const { inside = false, items, open }: Props = $props()

  let sheet = $state(false)
</script>

{#snippet photos()}
  <section>
    {#each items as { id } (id)}
      <button onclick={() => open(id)}>Photo {id}</button>
    {/each}
  </section>
{/snippet}

<main>
  <button onclick={() => (sheet = !sheet)}>Open sheet</button>

  {#if !sheet}
    {@render photos()}
  {/if}

  <Modal bind:open={sheet} backdrop panel title="Sheet">
    {#snippet trigger()}{/snippet}

    {@render photos()}

    {#if inside}
      <MediaLightbox {items} />
    {/if}
  </Modal>

  {#if !inside}
    <MediaLightbox {items} />
  {/if}
</main>
