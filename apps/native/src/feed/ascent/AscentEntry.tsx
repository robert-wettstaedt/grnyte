import type { ComponentProps } from 'react'
import { RowsEntry } from '../entry/RowsEntry'
import { AscentItem, type AscentReader } from './AscentItem'

type Props = AscentReader & Omit<ComponentProps<typeof RowsEntry>, 'inRows' | 'renderRow'>

/** An entry about one ascent, its photos large, or a session with each ascent's photos in its row. */
export function AscentEntry({ gradeOf, imperial, onRoute, renderNote, ...entry }: Props) {
  const { onMedia, onReact } = entry
  const reader = { gradeOf, imperial, onMedia, onReact, onRoute, renderNote }
  return <RowsEntry {...entry} inRows renderRow={(row, place) => <AscentItem {...reader} {...place} row={row} />} />
}
