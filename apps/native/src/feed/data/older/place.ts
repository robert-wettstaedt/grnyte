import { ms } from '@grnyte/shared/powersync/rows'

/** Where a row stands in the list's order: by time, then by id. */
export interface Place {
  createdAt: number
  id: number
}
/** A card with its place, read once. */
export interface Row extends Place {
  card: string
}

export function rowOf(card: string): Row {
  const { created_at, nid } = JSON.parse(card) as { created_at: string; nid: number }
  return { card, createdAt: ms(created_at) ?? 0, id: nid }
}

export const isOlder = (row: Place, than: Place) =>
  row.createdAt < than.createdAt || (row.createdAt === than.createdAt && row.id < than.id)
