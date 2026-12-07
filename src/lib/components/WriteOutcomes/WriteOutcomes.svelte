<script lang="ts">
  import Banner from '$lib/components/Banner/Banner.svelte'
  import Icon from '$lib/components/Icon/Icon.svelte'
  import { areaTypeLabel } from '$lib/entities/area/mapper'
  import { resolveIssueMessage } from '$lib/forms/issue'
  import { m } from '$lib/paraglide/messages'
  import type { Refusal, Subject } from '$lib/powersync/queue'
  import { createCopyButton } from '$lib/state/clipboard.svelte'
  import { motion } from '$lib/state/motion.svelte'
  import { slide } from 'svelte/transition'

  // Writes queued on this device that the server refused after their form had finished. Each stays until
  // dismissed, so a refusal that arrived while the app was closed is still seen.
  interface Props {
    ondismiss: (id: string) => unknown
    refusals: readonly Refusal[]
  }

  const { ondismiss, refusals }: Props = $props()

  const clip = createCopyButton()

  const kindLabel = (kind: Subject['kind']) =>
    kind === 'route' ? m.common_route() : kind === 'block' ? m.common_block() : areaTypeLabel(kind)
  const subjectLine = ({ kind, name, what }: Subject) => {
    const params = { kind: kindLabel(kind), name }
    if (what === 'ascent') return m.queued_subjectAscent(params)
    if (what === 'comment') return m.queued_subjectComment(params)
    return what === 'lines' ? m.queued_subjectLines(params) : m.queued_subjectEdit(params)
  }
  let copiedId = $state<string>()
</script>

<!-- fallow-ignore-next-line complexity -- one notice per refusal kind; covered by WriteOutcomes.svelte.test -->
{#if refusals.length > 0}
  <div class="flex flex-col gap-2 px-3 pt-2" transition:slide={{ duration: motion(150) }}>
    {#each refusals as refusal (refusal.id)}
      <div transition:slide={{ duration: motion(150) }}>
        <Banner tone="error">
          <span class="font-semibold">
            {refusal.subject == null ? m.queued_refusedTitle() : subjectLine(refusal.subject)}
          </span>
          <span>{refusal.message == null ? m.error_generic_title() : resolveIssueMessage(refusal.message)}</span>
          <span class="flex gap-2 pt-1">
            {#if refusal.href != null}
              <!-- eslint-disable svelte/no-navigation-without-resolve -- the entry's own form path plus a query -->
              <a
                class="btn btn-sm preset-filled-surface-950-50"
                href="{refusal.href}{refusal.href.includes('?') ? '&' : '?'}restore={refusal.id}"
              >
                {m.queued_open()}
              </a>
              <!-- eslint-enable svelte/no-navigation-without-resolve -->
            {:else if refusal.text != null}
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
            <button class="btn btn-sm preset-tonal-surface" type="button" onclick={() => ondismiss(refusal.id)}>
              {m.queued_dismiss()}
            </button>
          </span>
        </Banner>
      </div>
    {/each}
  </div>
{/if}
