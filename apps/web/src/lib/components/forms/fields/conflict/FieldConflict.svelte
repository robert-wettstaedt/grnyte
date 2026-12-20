<script lang="ts">
  import { conflictAuthor, type ConflictView } from '$lib/components/forms/seed/conflicts.svelte'
  import type { Snippet } from 'svelte'
  import ConflictNote from './ConflictNote.svelte'

  const { label, view }: { label: Snippet; view: ConflictView } = $props()
  const who = conflictAuthor(() => view)
</script>

<ConflictNote author={who.author} {label} {view} you={who.you} />
