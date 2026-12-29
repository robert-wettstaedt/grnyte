import type { RegionAccess } from '@grnyte/shared/entities/membership/region/permissions'
import { useState } from 'react'
import { useReader } from '../../account/useReader'
import { useFormRow, type Read } from './useFormRow'

/** Whether the row may be edited here, or why there is no form yet. */
export type EditState = 'denied' | 'missing' | 'ready' | 'waiting'

/** The row that a form edits, by its number or uuid, once the reader may. `stream` brings it. */
// fallow-ignore-next-line complexity -- CRAP only: a hook over live reads, no hook runner; each state is seen on devices
export function useEditable<Row>(
  read: Read<Row>,
  id: string,
  canEdit: (access: readonly RegionAccess[], row: Row, reader: number | undefined) => boolean,
  stream = 'map',
): { row: null | Row | undefined; state: EditState } {
  const { access, id: reader, ready } = useReader()
  const row = useFormRow(read, id, stream)
  // Once open it stays: the server checks every save, and what is typed would be lost.
  const [opened, setOpened] = useState(false)
  if (!opened && row != null && ready && canEdit(access, row, reader)) setOpened(true)
  return { row, state: opened ? 'ready' : row === null ? 'missing' : row == null || !ready ? 'waiting' : 'denied' }
}
