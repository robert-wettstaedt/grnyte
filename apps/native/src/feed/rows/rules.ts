import { MAX_ROWS } from '@grnyte/shared/entities/feed/event/card/cardView'
import { eventEntityKey, type EventEntityRef } from '@grnyte/shared/entities/feed/event/entity'
import { mediaWord } from '@grnyte/shared/media/word'
import { m } from '../../paraglide/messages'
import type { EntryRow } from './entity'

/** The rows an entry shows at first, the one its claim is about before the others, and the `rest` behind a line. */
export function cutRows(rows: EntryRow[], claimed: EventEntityRef | undefined) {
  const first = rows.find(({ ref }) => claimed != null && eventEntityKey(ref) === eventEntityKey(claimed))
  const all = first == null ? rows : [first, ...rows.filter((row) => row !== first)]
  return { rest: all.slice(MAX_ROWS), shown: all.slice(0, MAX_ROWS) }
}

/** Whether an entry is about one thing. */
export const isSingle = (rows: EntryRow[]) => rows.length <= 1

/** The photos a row shows itself. Those of the `single` row of an entry stand large above or below it. */
export const photosOf = ({ entity }: EntryRow, single: boolean) => (single ? [] : (entity?.files ?? []))

/** What stands behind the line of an entry: so many rows, and with `inRows` the photos they show themselves. */
export function leftOut(rest: EntryRow[], inRows: boolean) {
  const files = inRows ? rest.flatMap((row) => photosOf(row, false)) : []
  const words = new Set(files.map(mediaWord))
  const media = words.size === 1 ? [...words][0] : 'none'
  return [
    m.events_moreEntities({ count: rest.length }),
    files.length > 0 && m.events_summaryFiles({ count: files.length, media }),
  ]
    .filter(Boolean)
    .join(' · ')
}

/** Whether a row of several shows the button to react: after a reaction, or while it is open. */
export const showsAdd = ({ bar }: EntryRow, expanded: boolean) =>
  bar != null && !bar.readonly && (expanded || bar.chips.length > 0)
