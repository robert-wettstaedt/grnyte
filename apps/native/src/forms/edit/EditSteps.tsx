import type { RegionAccess } from '@grnyte/shared/entities/membership/region/permissions'
import type { AbstractPowerSyncDatabase } from '@powersync/common'
import { usePowerSync, useQuery } from '@powersync/react'
import { Stack, useLocalSearchParams } from 'expo-router'
import { useState, type ReactNode } from 'react'
import { useSignedIn } from '../../sync/collections'
import type { Saved, SavingForm } from '../actions/saveQueued'
import { withRefused } from '../refused/withRefused'
import { useEditable } from '../row/useEditable'
import type { Read } from '../row/useFormRow'
import { EditContext } from './EditContext'
import { replaced, writeOf, type Edited, type EditSave } from './edited'
import { EnteringContext } from './state/entering'
import { useEditForm } from './state/useEditForm'

type Named = Pick<Edited, 'description' | 'name'>
interface Props<Row extends Stored> {
  canEdit: (access: readonly RegionAccess[], row: Row) => boolean
  /** Screens of the form's own beside its first page and its description. */
  children?: ReactNode
  /** The write that `save` queues. */
  name: 'areas.update' | 'blocks.update'
  /** The row as it is on the device now, by its number or uuid. */
  query: (key: string) => [sql: string, parameters: unknown[]]
  /** The row the form opens with, for `useFormRow`. */
  read: Read<Row>
  save: (db: AbstractPowerSyncDatabase, edit: EditSave, form: SavingForm) => Promise<Saved>
  /** What the form edits of a row, if that is more than its name and description. */
  valuesOf?: (row: Row) => Edited
}

type Stored = Named & { id: string; nid: number; pending: null | number }

const nameAndText = ({ description, name }: Named): Edited => ({ description, name })

/** The form that edits a name and a description, such as an area's. It holds the changes and the save for all its pages. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its reads and saves have tests, checked on devices
export function EditSteps<Row extends Stored>({
  canEdit,
  children,
  name,
  query,
  read,
  save,
  valuesOf = nameAndText,
}: Props<Row>) {
  const db = usePowerSync()
  const { account } = useSignedIn()
  const { id, restore } = useLocalSearchParams<{ id: string; restore?: string }>()
  // Once: a later page of the form has no `restore`, and another function reads the row again.
  const [opens] = useState(() => withRefused(read, { name, restore, valuesOf, writeOf }))
  const { row, state } = useEditable(opens, id, canEdit)
  const [sql, parameters] = query(id)
  const live = useQuery<Row>(sql, parameters).data[0]
  const form = useEditForm<Edited>({
    live: live && { pending: live.pending, values: valuesOf(live) },
    refused: row?.refused,
    replaced,
    save: (edit, saving) => save(db, { account, id, ...edit }, saving),
    seed: row == null ? { description: '', name: '' } : valuesOf(row),
  })
  return (
    <EditContext value={{ ...form, state }}>
      <EnteringContext value={form.entering}>
        <Stack.Screen options={{ headerShown: false }} />
        <Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal', headerShadowVisible: false }}>{children}</Stack>
      </EnteringContext>
    </EditContext>
  )
}
