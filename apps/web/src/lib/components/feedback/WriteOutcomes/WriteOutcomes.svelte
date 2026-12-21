<script lang="ts">
  import { page } from '$app/state'
  import Icon from '$lib/components/display/visual/Icon/Icon.svelte'
  import { resolveIssueMessage } from '$lib/components/forms/validation/issue'
  import { areaTypeLabel } from '$lib/entities/guidebook/area/model/mapper'
  import { m } from '$lib/paraglide/messages'
  import type { ShownRefusal, ShownSubject } from '$lib/sync/powersync/db/namedSubject'
  import { motion } from '$lib/ui/context/motion.svelte'
  import { createCopyButton } from '$lib/ui/device/clipboard.svelte'
  import { replaceUrl } from '$lib/ui/navigation/navigation.svelte'
  import { slide } from 'svelte/transition'
  import { restoreHref } from './kept'

  // Writes queued on this device that the server refused after their form had finished. Each stays until
  // dismissed, so a refusal that arrived while the app was closed is still seen.
  interface Props {
    /** An edit is discarded behind an Undo toast instead of dismissed at once. */
    ondiscard: (id: string) => unknown
    ondismiss: (id: string) => unknown
    refusals: readonly ShownRefusal[]
  }

  const { ondiscard, ondismiss, refusals }: Props = $props()

  const clip = createCopyButton()

  const KIND_LABELS = { ascent: m.ascents_on, block: m.common_block, route: m.common_route }
  const kindLabel = (kind: ShownSubject['kind']) =>
    kind === 'area' || kind === 'sector' ? areaTypeLabel(kind) : KIND_LABELS[kind]()
  const subjectLine = ({ kind, name, what }: ShownSubject) => {
    const params = { kind: kindLabel(kind), name }
    if (what === 'ascent') return m.queued_subjectAscent(params)
    if (what === 'comment') return m.queued_subjectComment(params)
    if (what === 'create') return m.queued_subjectCreate(params)
    if (what === 'merge') return m.queued_subjectMerge(params)
    if (what === 'move') return m.queued_subjectMove(params)
    if (what === 'reorder') return m.queued_subjectReorder(params)
    return what === 'lines' ? m.queued_subjectLines(params) : m.queued_subjectEdit(params)
  }
  let copiedId = $state<string>()
</script>

<!-- fallow-ignore-next-line complexity -- one notice per refusal kind; covered by WriteOutcomes.svelte.test -->
{#if refusals.length > 0}
  <!-- Edge to edge like the StatusBar above it: one status area, not a card floating on the page. -->
  <div class="divide-error-500/20 flex flex-col divide-y" transition:slide={{ duration: motion(150) }}>
    {#each refusals as refusal (refusal.id)}
      <div
        class="preset-tonal-error flex items-start gap-2 px-4 py-2 text-sm"
        role="alert"
        transition:slide={{ duration: motion(150) }}
      >
        <Icon class="mt-0.5 flex-none" name="circle-alert" size={16} />
        <div class="flex min-w-0 flex-col gap-1">
          <span class="font-semibold">
            {refusal.subject == null ? m.queued_refusedTitle() : subjectLine(refusal.subject)}
          </span>
          <span>{refusal.message == null ? m.error_generic_title() : resolveIssueMessage(refusal.message)}</span>
          {#if refusal.writes != null && refusal.href == null}
            <span>{m.queued_subjectGone()}</span>
          {/if}
          {#if refusal.dependents != null && refusal.dependents > 0}
            <span>{m.queued_dependents({ count: refusal.dependents })}</span>
          {/if}
          <span class="flex gap-2 pt-1">
            {#if refusal.href != null}
              <!-- eslint-disable svelte/no-navigation-without-resolve -- the entry's own form path plus a query -->
              <a
                class="btn btn-sm preset-filled-surface-950-50"
                href={restoreHref({ href: refusal.href, id: refusal.id })}
                onclick={(event) => {
                  if (
                    event.defaultPrevented ||
                    event.altKey ||
                    event.metaKey ||
                    event.ctrlKey ||
                    event.shiftKey ||
                    refusal.href?.split('?')[0] !== page.url.pathname
                  )
                    return
                  event.preventDefault()
                  replaceUrl(event.currentTarget.href)
                }}
              >
                {m.queued_open()}
              </a>
              <!-- eslint-enable svelte/no-navigation-without-resolve -->
            {/if}
            <!-- A kept group offers its words beside Open: the form holds only the root's. -->
            {#if refusal.text != null && (refusal.href == null || refusal.dependents != null)}
              {@const text = refusal.text}
              <!-- Its card is gone from the device, so the words go where the person can post them again. -->
              <button
                class="btn btn-sm preset-filled-surface-950-50"
                type="button"
                onclick={() => {
                  copiedId = refusal.id
                  clip.copy(text)
                }}
              >
                <Icon name={clip.copied && copiedId === refusal.id ? 'check' : 'copy'} size={14} />
                {m.queued_copy()}
              </button>
            {/if}
            {#if refusal.writes != null || refusal.dependents != null}
              <button class="btn btn-sm preset-tonal-surface" type="button" onclick={() => ondiscard(refusal.id)}>
                {refusal.dependents == null ? m.queued_discard() : m.queued_discardCreate()}
              </button>
            {:else}
              <button class="btn btn-sm preset-tonal-surface" type="button" onclick={() => ondismiss(refusal.id)}>
                {m.queued_dismiss()}
              </button>
            {/if}
          </span>
        </div>
      </div>
    {/each}
  </div>
{/if}
