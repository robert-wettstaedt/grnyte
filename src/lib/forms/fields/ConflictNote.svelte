<script lang="ts">
  import Avatar from '$lib/components/Avatar/Avatar.svelte'
  import Message from '$lib/components/Message/Message.svelte'
  import Name from '$lib/components/Message/Name.svelte'
  import RelativeTime from '$lib/components/RelativeTime/RelativeTime.svelte'
  import type { Author } from '$lib/entities/displayName'
  import { theirsLabel, type ConflictSide, type ConflictView } from '$lib/forms/conflicts.svelte'
  import { resolveMessage, type MessageKey } from '$lib/i18n/message'
  import { m } from '$lib/paraglide/messages'
  import { SegmentedControl } from '@skeletonlabs/skeleton-svelte'
  import type { Snippet } from 'svelte'

  // Who changed a field the form also changed, and the Mine | Theirs switch (design D8). `author` has a null id
  // for nobody we can name; `you` when it was the caller.
  const { author, label, view, you }: { author: Author; label: Snippet; view: ConflictView; you: boolean } = $props()
  // A key, so a named author's name can pulse until its row syncs.
  const sentence: MessageKey = $derived.by(() => {
    if (you) return view.offline ? 'queued_conflictYouOffline' : 'queued_conflictYouEditing'
    if (author.id == null) return view.offline ? 'queued_conflictSomeoneOffline' : 'queued_conflictSomeoneEditing'
    return view.offline ? 'queued_conflictByOffline' : 'queued_conflictByEditing'
  })
  const sides = ['mine', 'theirs'] as const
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

{#snippet said()}
  {#if author.name === '' && sentence.startsWith('queued_conflictBy')}
    <Message key={sentence} parts={{ name: authorName }} />
  {:else}
    {resolveMessage(sentence, { name: author.name })}
  {/if}
{/snippet}

{#snippet when()}
  {#if view.at != null}
    <RelativeTime at={Date.parse(view.at)} class="text-surface-600-400 flex-none text-xs whitespace-nowrap" />
  {/if}
{/snippet}

{#snippet sideSwitch()}
  <SegmentedControl value={side} onValueChange={(details) => view.pick(details.value as ConflictSide)}>
    <SegmentedControl.Control class="w-full">
      <SegmentedControl.Indicator class="preset-filled-primary-500" />
      {#each sides as choice (choice)}
        <SegmentedControl.Item
          class="min-w-0"
          disabled={choice === 'theirs' && !view.theirsReady}
          onclick={() => view.pick(choice)}
          value={choice}
        >
          <SegmentedControl.ItemText class="data-[state=checked]:text-primary-contrast-500 min-w-0 truncate">
            {choice === 'mine' ? m.queued_mine() : theirsLabel(author, you)}
          </SegmentedControl.ItemText>
          <SegmentedControl.ItemHiddenInput />
        </SegmentedControl.Item>
      {/each}
    </SegmentedControl.Control>
  </SegmentedControl>
{/snippet}

<div class="space-y-2" onchange={stop} oninput={stop} role="group">
  <!-- Who and when wrap under the label when both do not fit (a German label with OPTIONAL at 375). -->
  <div class="flex flex-wrap items-center gap-x-2 gap-y-1">
    <div class="min-w-0">{@render label()}</div>
    <span aria-hidden="true" class="ml-auto flex flex-none items-center gap-1.5">
      <Avatar {author} size={16} />
      {@render when()}
    </span>
  </div>
  <p class="sr-only">{@render said()} {@render when()}</p>
  {@render sideSwitch()}
</div>
