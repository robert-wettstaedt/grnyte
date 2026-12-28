/**
 * One emoji chip on an event: the emoji, how many people sent it, and whether you are one of them.
 *
 * Counted over one event's reactions, or over those of all events a row is about (`joinBars`).
 */
export interface ReactionChip {
  count: number
  emoji: string
  /** Whether the signed-in user is one of the reactors, which is what the toggle reads. */
  mine: boolean
  /** Every reactor, in the order they arrived. What the long press popover lists. */
  names: string[]
}

/** One person's one emoji on one event. */
export interface ReactionListItem {
  emoji: string
  userFk: null | number
  /** The reactor's username; empty while the user row has not synced. */
  userName: string
}

/**
 * The quick row, in this order, for everyone.
 *
 * Fixed rather than recently-used: a reordering row means the button under your thumb changes
 * meaning week to week, and for five fingertip-sized targets that is how the wrong one gets sent.
 * Muscle memory is the point.
 *
 * Five distinct meanings, not three shades of "nice": agreement, disagreement, effort, impressed,
 * doubt. The full picker is behind them; this is only what the app promotes.
 */
export const QUICK_REACTIONS = ['👍', '👎', '💪', '🔥', '🤔'] as const

/**
 * Reactions folded into chips.
 *
 * No dedupe by person: `reactions_one_emoji_idx` is one emoji per person per event. A caller with
 * the reactions of several events counts a person once itself, as `joinBars` does.
 *
 * Chips keep first-seen order rather than being sorted, so a new emoji appends instead of
 * shuffling the ones already under the reader's thumb.
 */
export function reactionChips(
  reactions: readonly ReactionListItem[],
  currentUserFk: number | undefined,
): ReactionChip[] {
  const chips = new Map<string, ReactionChip>()

  for (const reaction of reactions) {
    const chip = chips.get(reaction.emoji) ?? { count: 0, emoji: reaction.emoji, mine: false, names: [] }
    chip.count += 1
    chip.mine ||= reaction.userFk === currentUserFk
    chip.names.push(reaction.userName)
    chips.set(reaction.emoji, chip)
  }

  return [...chips.values()]
}

/** The chips once the reader holds `emoji`, or none: one emoji per person, so the one held before goes. */
export function withOwnEmoji(chips: readonly ReactionChip[], emoji: string | undefined, name: string): ReactionChip[] {
  const next = chips.flatMap((chip) => {
    if (chip.emoji === emoji && !chip.mine) {
      return [{ ...chip, count: chip.count + 1, mine: true, names: [...chip.names, name] }]
    }
    if (chip.emoji !== emoji && chip.mine) {
      if (chip.count === 1) return []
      const at = chip.names.lastIndexOf(name)
      return [{ ...chip, count: chip.count - 1, mine: false, names: chip.names.filter((_, i) => i !== at) }]
    }
    return [chip]
  })
  if (emoji != null && !next.some((chip) => chip.emoji === emoji)) {
    next.push({ count: 1, emoji, mine: true, names: [name] })
  }
  return next
}
