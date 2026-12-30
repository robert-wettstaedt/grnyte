import type { ComponentProps } from 'react'
import { RowsEntry } from '../entry/RowsEntry'
import type { EntryRow } from '../rows/entity'
import { PlaceItem } from './PlaceItem'
import { mapOf, whereOf } from './rules'

interface Props extends Omit<ComponentProps<typeof RowsEntry>, 'inRows' | 'renderRow'> {
  onOpen: (row: EntryRow) => void
}

/** An entry about areas, blocks or routes, and the photos that came with one. */
export function PlaceEntry({ onOpen, ...entry }: Props) {
  const { gradeOf, onReact, view } = entry
  return (
    <RowsEntry
      {...entry}
      renderRow={(row, single) => (
        <PlaceItem
          at={mapOf(row, view)}
          gradeOf={gradeOf}
          onOpen={() => onOpen(row)}
          onReact={onReact}
          row={row}
          single={single}
          where={whereOf(row, view)}
        />
      )}
    />
  )
}
