import type { ReactionChip } from '@grnyte/shared/entities/feed/reaction/chips'

/** What the reader holds after a tap on `tapped`: that emoji, or none if it was theirs already. */
export const chosen = (chips: readonly Pick<ReactionChip, 'emoji' | 'mine'>[], tapped: string): string | undefined =>
  chips.some(({ emoji, mine }) => mine && emoji === tapped) ? undefined : tapped

/** Whether a tap on `tapped` takes back the only reaction there is. */
export const takesLast = (chips: readonly Pick<ReactionChip, 'count' | 'emoji' | 'mine'>[], tapped: string): boolean =>
  chips.length === 1 && chips.every(({ count, emoji, mine }) => mine && count === 1 && emoji === tapped)

/** Everyone who reacted, each with their emoji. One person gives one emoji, so nobody comes twice. */
export const peopleOf = (chips: readonly Pick<ReactionChip, 'emoji' | 'names'>[]) =>
  chips.flatMap(({ emoji, names }) => names.map((name) => ({ emoji, name })))
