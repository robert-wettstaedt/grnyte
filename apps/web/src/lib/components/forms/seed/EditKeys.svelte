<script lang="ts">
  import type { StoreField } from '../core/store.svelte'

  // An edit form's identity, absent on create. Rendered so the seed is observable.
  const { id }: { id: StoreField<unknown> } = $props()
</script>

{#if id.value() != null}
  <input {...id.as('hidden')} />
{/if}
