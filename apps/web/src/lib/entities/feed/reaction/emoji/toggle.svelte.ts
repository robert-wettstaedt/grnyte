import * as z from '$lib/components/forms/validation/zod'
import type { ReactionChip } from '$lib/entities/feed/reaction/model/dto'
import { withOwnEmoji } from '$lib/entities/feed/reaction/model/mapper'
import { toggleReaction } from '$lib/entities/feed/reaction/write/writes'
import { toAuthor } from '$lib/entities/ref/displayName'
import { createTap } from '$lib/ui/connectivity/wanted.svelte'
import { getGlobalState } from '$lib/ui/context/global.svelte'
import { toggleReactionSchema } from '@grnyte/shared/entities/feed/reaction/schema'

/** What a reaction hangs off: an event, or one comment under it. */
export interface ReactionTarget {
  /** The comment, when the reaction is on what somebody SAID rather than on the card. */
  commentId?: number
  eventId: number
}

/** Sends, changes or clears one emoji on one target; the device queue keeps quick taps in order. A refusal is
 *  swallowed: the bar shows the read again. */
export function createReactionToggle(target: () => ReactionTarget, read: () => ReactionChip[]) {
  const global = getGlobalState()
  const stored = $derived(read().find((chip) => chip.mine)?.emoji)
  const tap = createTap(
    () => stored,
    () => `${target().eventId}:${target().commentId ?? ''}`,
  )
  const name = $derived(toAuthor(global.user?.id, global.user?.username).name)
  const chips = $derived(tap.value === stored ? read() : withOwnEmoji(read(), tap.value, name))

  return {
    get chips() {
      return chips
    },
    async toggle(picked: string): Promise<void> {
      try {
        const emoji = z.parse(toggleReactionSchema.shape.emoji, picked)
        // The tap names its state, so a queued or resent one lands where it showed: no answer to read back.
        const on = tap.value !== emoji
        await tap.show(on ? emoji : undefined, toggleReaction({ ...target(), emoji, on }))
      } catch {
        // The bar shows the read again.
      }
    },
  }
}
