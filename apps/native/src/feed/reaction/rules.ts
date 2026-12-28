import type { ReactionChip } from '@grnyte/shared/entities/feed/reaction/chips'

/** What the reader holds after a tap on `tapped`: that emoji, or none if it was theirs already. */
export const chosen = (chips: readonly Pick<ReactionChip, 'emoji' | 'mine'>[], tapped: string): string | undefined =>
  chips.some(({ emoji, mine }) => mine && emoji === tapped) ? undefined : tapped

/** Whether a tap on `tapped` takes back all there is. The reader can hold two, from two events of a row. */
export const takesLast = (chips: readonly Pick<ReactionChip, 'count' | 'emoji' | 'mine'>[], tapped: string): boolean =>
  chosen(chips, tapped) == null && chips.every(({ count, mine }) => mine && count === 1)

/** Everyone who reacted, each with their emoji. Only somebody who gave two to two events of a row comes twice. */
export const peopleOf = (chips: readonly Pick<ReactionChip, 'emoji' | 'names'>[]) =>
  chips.flatMap(({ emoji, names }) => names.map((name) => ({ emoji, name })))
