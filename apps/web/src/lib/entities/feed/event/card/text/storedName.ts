import { blockName } from '$lib/entities/guidebook/block/model/mapper'
import { toDisplayName } from '$lib/entities/ref/displayName'
import { NAMELESS, readStoredName as read } from '@grnyte/shared/entities/feed/event/change/storedName'

/** A stored name as a reader sees it. */
export const readStoredName = (value: string | undefined): string | undefined =>
  read(value, (order) => (order == null ? toDisplayName('') : blockName('', order)))

/** What history stores for a name: the name itself, or the marker (with a block's slot). */
export function storedName(name: null | string, blockOrder?: number): string {
  if (name != null && name.trim() !== '') return name
  return blockOrder == null ? NAMELESS : `${NAMELESS}${blockOrder}`
}
