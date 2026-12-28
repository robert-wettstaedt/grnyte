<script lang="ts">
  import Dialog from './Dialog.svelte'

  // A list whose rows each carry a confirm step, plus one opened from its trigger or from a plain button.
  interface Props {
    /** Runs inside the confirm, after the row is gone. */
    onconfirmed?: () => void
  }

  const { onconfirmed }: Props = $props()

  let rows = $state(['a', 'b'])
  let open = $state(false)
  let menuOpen = $state(true)

  // The row goes before the action resolves, as a write to the device does.
  const remove = async (row: string) => {
    rows = rows.filter((other) => other !== row)
    await Promise.resolve()
    onconfirmed?.()
  }
</script>

<main>
  <section aria-label="Rows">
    {#each rows as row (row)}
      <article>
        <Dialog onsave={() => remove(row)} saveText="Confirm {row}" title="Remove row {row}">
          {#snippet trigger(props)}
            <button {...props} type="button">Remove {row}</button>
          {/snippet}
        </Dialog>
      </article>
    {/each}
  </section>
  <button onclick={() => (open = true)} type="button">Leave</button>
  <button type="button">Elsewhere</button>
</main>

<!-- A menu no button is known for, closed by its own row. -->
<div hidden={!menuOpen} role="dialog">
  <button
    onclick={() => {
      menuOpen = false
      open = true
    }}
    type="button"
  >
    Leave from menu
  </button>
</div>

<Dialog
  {open}
  onOpenChange={(details) => (open = details.open)}
  onsave={() => {}}
  saveText="Confirm leave"
  title="Leave"
>
  {#snippet trigger(props)}
    <button {...props} type="button">Leave by trigger</button>
  {/snippet}
</Dialog>
