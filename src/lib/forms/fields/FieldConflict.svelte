<script lang="ts">
  import { toActor, type Author } from '$lib/entities/displayName'
  import { userById } from '$lib/entities/user/resources.svelte'
  import type { ConflictView } from '$lib/forms/conflicts.svelte'
  import { m } from '$lib/paraglide/messages'
  import { getGlobalState } from '$lib/state/global.svelte'
  import ConflictNote from './ConflictNote.svelte'

  // A null `by` or a member the device no longer holds is nobody we can name.
  const { view }: { view: ConflictView } = $props()

  const global = getGlobalState()
  const user = userById(() => view.by ?? -1, { enabled: () => view.by != null })
  const author: Author = $derived(
    view.by == null
      ? { id: null, name: m.queued_someoneElse() }
      : toActor(view.by, user.data?.username, user.phase.kind === 'answered'),
  )
</script>

<ConflictNote {author} {view} you={view.by != null && view.by === global.user?.id} />
