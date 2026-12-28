<!--
  The one line a detail page carries about its own record: who last touched it, and when.
  Tapping it opens the full audit log.

  Deliberately not a feed of everything under the entity. A sector's blocks, a block's routes
  and a route's ascents all name it as their parent, and none of them is a change to it; the
  question this answers is "when was this last edited", which is the one the page cannot
  answer from anything else it renders.
-->
<script lang="ts">
  import Row from '$lib/components/display/entity/EntityRow/row/Row.svelte'
  import Avatar from '$lib/components/display/visual/Avatar.svelte'
  import Icon from '$lib/components/display/visual/Icon/Icon.svelte'
  import { besideSheet } from '$lib/components/overlay/Modal/layout/placement'
  import Modal from '$lib/components/overlay/Modal/Modal.svelte'
  import { eventList } from '$lib/entities/feed/event/model/resources.svelte'
  import { usersByIds } from '$lib/entities/membership/user/model/resources.svelte'
  import { toAuthor } from '$lib/entities/ref/displayName'
  import { m } from '$lib/paraglide/messages'
  import { quietly } from '$lib/ui/connectivity/pill.svelte'
  import { now } from '$lib/ui/device/now.svelte'
  import { timeAgo } from '$lib/ui/i18n/ago.svelte'
  import { resolveMessage } from '$lib/ui/i18n/message'
  import { eventLines } from '@grnyte/shared/entities/feed/event/card/line'
  import { metaLine } from '@grnyte/shared/entities/feed/event/card/meta'
  import type { EventObjectType } from '@grnyte/shared/entities/feed/event/object'
  import EventLog from '../../feed/EventLog.svelte'

  interface Props {
    /**
     * This row sits inside the explore panel, so on desktop the log opens as a second panel
     * beside it rather than as a right-hand aside. Mirrors `MoreMenu`'s `panel`, which the same
     * area and block pages already use; the route page is standalone and leaves it off.
     */
    beside?: boolean
    /** The entity's own creation stamp, off its DTO. */
    createdAt: Date | undefined
    /** The entity's own creator, off its DTO. Resolved to a name only when the log is empty. */
    createdBy: null | number
    /** Whether the log mounts the media viewer. Off where the host page already has one. */
    lightbox?: boolean
    /** Whether the log is up, for a host that has to stand down while it is (see the route page). */
    open?: boolean
    /** A queued edit not uploaded yet: said in place of the last-edited time, which only the server's copy has. */
    pending?: boolean
    /**
     * The scope, as two primitives rather than an object. The object is built here, so it keeps
     * its identity while the host's DTO is replaced on every Zero emit: `eventFeed` resets its
     * window and its acknowledged mark whenever its filter changes, and a reader who had loaded
     * four pages would be thrown back to the newest one by an edit somebody else made.
     */
    scopeId: string
    scopeType: EventObjectType
  }

  let {
    beside = false,
    createdAt,
    createdBy,
    lightbox = true,
    open = $bindable(false),
    pending = false,
    scopeId,
    scopeType,
  }: Props = $props()

  const scope = $derived({ id: scopeId, type: scopeType })
  /** The same identity as a value, for the one place that has to compare rather than pass it on. */
  const scopeKey = $derived(`${scopeType}:${scopeId}`)

  // One row is the whole question, built quietly so each card does not hold the screen's pill. The
  // sheet opens its own window, so a reader who never taps this never syncs the log.
  const latest = quietly(() => eventList(() => ({ limit: 1, scope })))
  // Through the line builder, because `metaLine` reads a card line rather than an event. It only
  // asks whether the newest one is the record appearing or a change to it.
  const latestRow = $derived(latest.data[0] == null ? undefined : eventLines(latest.data[0])[0])

  // Only ever needed when the log came back empty, which is the one case the row cannot answer
  // from a row's own `user` relation. An empty id list is how a resource is switched off here.
  const creator = quietly(() =>
    usersByIds(() => (latest.phase.kind === 'answered' && latest.phase.empty && createdBy != null ? [createdBy] : [])),
  )

  // Held back until the log has answered. Deciding early would read the entity's own stamp,
  // say "Created ...", and then flip to "Updated ..." a tick later; `ready` came with a stale row.
  const line = $derived(
    latest.phase.kind !== 'answered'
      ? undefined
      : metaLine({
          createdAt,
          creator: toAuthor(createdBy, creator.data[0]?.username),
          latest: latestRow,
          now: now(),
        }),
  )

  const label = $derived(
    line == null
      ? undefined
      : resolveMessage(line.key, {
          actor: line.actor.name,
          time: timeAgo(line.timestamp),
        }),
  )

  // Beside the explore panel, paired with `MoreMenu` (backdrop z-40 under the panel's z-50 keeps the
  // record lit). Standalone, a right-hand aside: a popover would cap at this page-bottom trigger.
  const panelClass = $derived(beside ? besideSheet : 'fixed inset-y-0 right-0 z-60')
  const contentClass = $derived(beside ? 'h-full w-80' : 'h-full w-96 rounded-none border-y-0 border-r-0 lg:w-105')

  // A sheet holding one entity's log has to close when the page stops being about that entity.
  // The explore sheets and the route page both re-target in place (prev/next siblings), so
  // without this the log would either survive onto the next record or, since the row unmounts
  // while the new query loads, close and re-animate itself open showing somebody else's history.
  $effect(() => {
    void scopeKey
    open = false
  })
</script>

{#if pending || (label != null && line != null)}
  <!-- No `nested`: that raises a sheet over another `$lib` Modal sheet, and the explore sheet is
       not one. `backdrop` alone already clears it, which is how MoreMenu opens from these pages. -->
  <Modal backdrop {contentClass} bind:open panel {panelClass} snapPoints={[0.9]} title={m.feed_title()}>
    {#snippet trigger()}
      <Row
        title={(pending ? undefined : label) ?? m.queued_notUploaded()}
        wrap
        onclick={() => (open = true)}
        {rightContent}
      >
        {#if pending || line == null}
          <span class="preset-tonal-warning flex size-10 flex-none items-center justify-center rounded-full">
            <Icon name="cloud-off" size={18} />
          </span>
        {:else}
          <!-- `loading` rather than the "?" initials: an unknown actor is one the sentence has
               already dropped, so the avatar must not assert a person either. -->
          <Avatar author={line.actor} size={40} solid />
        {/if}
      </Row>
    {/snippet}

    <!-- Mounted with the sheet, so the 50-row window and its hydration start on the tap. -->
    {#if open}
      <EventLog emptyLabel={label ?? m.queued_notUploaded()} {lightbox} {scope} />
    {/if}
  </Modal>
{/if}

{#snippet rightContent()}
  <Icon name="history" size={17} class="text-surface-500 shrink-0" />
{/snippet}
