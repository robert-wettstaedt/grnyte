<script lang="ts">
  import { conflictInset, type ConflictView } from '$lib/components/forms/seed/conflicts.svelte'
  import type { Snippet } from 'svelte'
  import FieldConflict from './FieldConflict.svelte'

  // A field without a `<label>` of its own: its header row, and on a conflict the inset with who and when on it.
  const {
    children,
    class: className,
    conflict,
    header,
  }: { children: Snippet; class: string; conflict?: ConflictView; header: Snippet } = $props()
</script>

<div class={[className, conflict && conflictInset]}>
  {#if conflict}
    <FieldConflict label={header} view={conflict} />
  {:else}
    {@render header()}
  {/if}
  {@render children()}
</div>
