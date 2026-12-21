<script lang="ts">
  import Avatar from '$lib/components/display/visual/Avatar.svelte'
  import Message from '$lib/components/feedback/states/Message.svelte'
  import Name from '$lib/components/feedback/states/Name.svelte'
  import { resolveIssueMessage } from '$lib/components/forms/validation/issue'
  import { usersByIds } from '$lib/entities/membership/user/model/resources.svelte'
  import { toActor, type Author } from '$lib/entities/ref/displayName'
  import { m } from '$lib/paraglide/messages'
  import type { ShownRefusal } from '$lib/sync/powersync/db/namedSubject'
  import { discardRefusal } from '$lib/ui/connectivity/engine'
  import { getGlobalState } from '$lib/ui/context/global.svelte'
  import { motion } from '$lib/ui/context/motion.svelte'
  import type { MessageKey } from '$lib/ui/i18n/message'
  import { slide } from 'svelte/transition'
  import { restoreHref } from './kept'

  // A refused offline edit of the entity this page shows, kept until saved or discarded (design D9).
  const { refusal }: { refusal: ShownRefusal } = $props()

  const global = getGlobalState()
  const ids = $derived([...new Set((refusal.conflicts ?? []).flatMap(({ by }) => (by == null ? [] : [by])))])
  const users = usersByIds(() => ids)
  const editors: Author[] = $derived(
    ids.map((id) => toActor(id, users.data?.find((user) => user.id === id)?.username, users.phase.kind === 'answered')),
  )
  const sentence: string | undefined | { key: MessageKey; params?: Record<string, unknown> } = $derived.by(() => {
    if (refusal.conflicts == null || refusal.conflicts.length === 0) {
      return refusal.message == null ? undefined : resolveIssueMessage(refusal.message)
    }
    const [first] = editors
    if (first == null) return m.queued_conflictSomeoneOffline()
    if (editors.length > 1) return { key: 'queued_reviewOthers', params: { count: editors.length - 1 } }
    return first.id === global.user?.id ? m.queued_conflictYouOffline() : { key: 'queued_conflictByOffline' }
  })
</script>

{#snippet firstName()}<Name value={editors[0]?.name} />{/snippet}

<div
  class="preset-tonal-warning flex items-start gap-2 rounded-xl p-3 text-sm"
  transition:slide={{ duration: motion(150) }}
>
  {#if editors.length > 0}
    <span class="flex flex-none -space-x-1.5">
      {#each editors.slice(0, 3) as author (author.id)}
        <span class="ring-surface-50-950 rounded-full ring-2"><Avatar {author} size={20} /></span>
      {/each}
    </span>
  {/if}
  <div class="min-w-0 flex-1 space-y-2">
    <p>
      <span class="font-semibold">{m.queued_reviewTitle()}</span>
      {#if typeof sentence === 'string'}
        <span class="block">{sentence}</span>
      {:else if sentence != null}
        <span class="block"><Message key={sentence.key} params={sentence.params} parts={{ name: firstName }} /></span>
      {/if}
    </p>
    <span class="flex flex-wrap gap-2">
      {#if refusal.href != null}
        <!-- eslint-disable svelte/no-navigation-without-resolve -- the entry's own form path plus a query -->
        <a class="btn btn-sm preset-filled-surface-950-50" href={restoreHref({ href: refusal.href, id: refusal.id })}>
          {m.queued_review()}
        </a>
        <!-- eslint-enable svelte/no-navigation-without-resolve -->
      {/if}
      <button class="btn btn-sm preset-tonal-surface" type="button" onclick={() => discardRefusal(refusal.id)}>
        {m.queued_discard()}
      </button>
    </span>
  </div>
</div>
