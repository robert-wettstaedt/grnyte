<script lang="ts">
  import Avatar from '$lib/components/Avatar/Avatar.svelte'
  import Message from '$lib/components/Message/Message.svelte'
  import Name from '$lib/components/Message/Name.svelte'
  import type { Author } from '$lib/entities/displayName'
  import type { ConflictSide, ConflictView } from '$lib/forms/conflicts.svelte'
  import { resolveMessage, type MessageKey } from '$lib/i18n/message'
  import { formatUploadedAt } from '$lib/i18n/relativeTime'
  import { m } from '$lib/paraglide/messages'
  import { getLocale } from '$lib/paraglide/runtime'
  import { motion } from '$lib/state/motion.svelte'
  import { now } from '$lib/state/now.svelte'
  import { SegmentedControl } from '@skeletonlabs/skeleton-svelte'
  import { slide } from 'svelte/transition'

  // Who changed a field the form also changed, and the Mine | Theirs switch (design D8). `author` has a null id
  // for nobody we can name; `you` when it was the caller.
  const { author, view, you }: { author: Author; view: ConflictView; you: boolean } = $props()
  // A key, so a named author's name can pulse until its row syncs.
  const sentence: MessageKey = $derived.by(() => {
    if (you) return view.offline ? 'queued_conflictYouOffline' : 'queued_conflictYouEditing'
    if (author.id == null) return view.offline ? 'queued_conflictSomeoneOffline' : 'queued_conflictSomeoneEditing'
    return view.offline ? 'queued_conflictByOffline' : 'queued_conflictByEditing'
  })
  const duration = $derived(motion(150))
  const sides = [
    { label: m.queued_mine(), value: 'mine' },
    { label: m.queued_theirs(), value: 'theirs' },
  ] as const
  // Skeleton re-reads `value` while tearing down, after a saved form's rows are gone: it gets a copy.
  // svelte-ignore state_referenced_locally
  // eslint-disable-next-line svelte/prefer-writable-derived -- a $derived would recompute on that read
  let side = $state(view.side)
  $effect.pre(() => {
    side = view.side
  })
  // The switch's own radios must not read as an edit of the field around it.
  const stop = (event: Event) => event.stopPropagation()
</script>

{#snippet authorName()}<Name value={author.name} />{/snippet}

<div class="mb-2 space-y-2" onchange={stop} oninput={stop} role="group" transition:slide={{ duration }}>
  <p class="flex items-start gap-2 text-sm">
    <span class="flex-none"><Avatar {author} size={20} /></span>
    <span class="min-w-0 flex-1">
      {#if author.name === '' && sentence.startsWith('queued_conflictBy')}
        <Message key={sentence} parts={{ name: authorName }} />
      {:else}
        {resolveMessage(sentence, { name: author.name })}
      {/if}
    </span>
    {#if view.at != null}
      <span class="text-surface-600-400 flex-none text-xs whitespace-nowrap">
        {formatUploadedAt(Date.parse(view.at), now(), getLocale())}
      </span>
    {/if}
  </p>
  <SegmentedControl value={side} onValueChange={(details) => view.pick(details.value as ConflictSide)}>
    <SegmentedControl.Control class="w-full">
      <SegmentedControl.Indicator class="preset-filled-primary-500" />
      {#each sides as choice (choice.value)}
        <SegmentedControl.Item
          disabled={choice.value === 'theirs' && !view.theirsReady}
          onclick={() => view.pick(choice.value)}
          value={choice.value}
        >
          <SegmentedControl.ItemText class="data-[state=checked]:text-primary-contrast-500">
            {choice.label}
          </SegmentedControl.ItemText>
          <SegmentedControl.ItemHiddenInput />
        </SegmentedControl.Item>
      {/each}
    </SegmentedControl.Control>
  </SegmentedControl>
</div>
