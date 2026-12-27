import type { ComponentProps } from 'react'
import { RowsEntry } from '../entry/RowsEntry'
import type { EntryRow } from '../rows/entity'
import { PlaceItem } from './PlaceItem'
import { mapOf, whereOf } from './rules'

interface Props extends Omit<ComponentProps<typeof RowsEntry>, 'inRows' | 'renderRow'> {
  /** A grade as it reads in the reader's scale, once the grades have arrived. */
  gradeOf: (id: number) => string | undefined
  onOpen: (row: EntryRow) => void
}

/** An entry about areas, blocks or routes, and the photos that came with one. */
export function PlaceEntry({ gradeOf, onOpen, ...entry }: Props) {
  const { onReact, view } = entry
  return (
    <RowsEntry
      {...entry}
      renderRow={(row, place) => (
        <PlaceItem
          {...place}
          at={mapOf(row, view)}
          gradeOf={gradeOf}
          onOpen={() => onOpen(row)}
          onReact={onReact}
          row={row}
          where={whereOf(row, view)}
        />
      )}
    />
  )
}
