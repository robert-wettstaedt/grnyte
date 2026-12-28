import type { RegionAccess } from '@grnyte/shared/entities/membership/region/permissions'
import type { AbstractPowerSyncDatabase } from '@powersync/common'
import { usePowerSync, useQuery } from '@powersync/react'
import { Stack, useLocalSearchParams } from 'expo-router'
import { useState, type ReactNode } from 'react'
import { useSignedIn } from '../../sync/collections'
import type { Saved, SavingForm } from '../actions/saveQueued'
import { useQueuedSave } from '../actions/useQueuedSave'
import { useConflicts } from '../conflict/useConflicts'
import { useEditable } from '../row/useEditable'
import { EditContext } from './EditContext'
import { replaced, type Edited, type EditSave } from './edited'

type Named = Pick<Edited, 'description' | 'name'>

interface Props<Row extends Named> {
  canEdit: (access: readonly RegionAccess[], row: Row) => boolean
  /** Screens of the form's own beside its first page and its description. */
  children?: ReactNode
  /** The row as it is on the device now, by its number or uuid. */
  query: (key: string) => [sql: string, parameters: unknown[]]
  /** The row the form opens with, for `useFormRow`. */
  read: (db: AbstractPowerSyncDatabase, key: string, online: boolean) => Promise<null | Row | undefined>
  save: (db: AbstractPowerSyncDatabase, edit: EditSave, form: SavingForm) => Promise<Saved>
  /** What the form edits of a row, if that is more than its name and description. */
  valuesOf?: (row: Row) => Edited
}

const nameAndText = ({ description, name }: Named): Edited => ({ description, name })

/** The form that edits a name and a description, such as an area's. It holds the changes and the save for all its pages. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its reads and saves have tests, checked on devices
export function EditSteps<Row extends Named>({
  canEdit,
  children,
  query,
  read,
  save,
  valuesOf = nameAndText,
}: Props<Row>) {
  const db = usePowerSync()
  const { account } = useSignedIn()
  const { id } = useLocalSearchParams<{ id: string }>()
  const { row, state } = useEditable(read, id, canEdit)
  const [changes, setChanges] = useState<Partial<Edited>>({})
  const seed = row == null ? { description: '', name: '' } : valuesOf(row)
  const values = { ...seed, ...changes }
  const [sql, parameters] = query(id)
  const live = useQuery<Row & { pending: null | number }>(sql, parameters).data[0]
  // A write of this device stands there until the server's copy replaces it.
  const now = live == null || live.pending === 1 ? undefined : valuesOf(live)
  const conflicts = useConflicts<Edited>({
    onChange: (change) => setChanges((current) => ({ ...current, ...change })),
    seed,
    stored: now,
    values,
  })
  const was = { ...replaced(conflicts.seed, values), ...conflicts.asked }
  const queued = useQueuedSave(
    Object.keys(was).length > 0,
    (form) => save(db, { account, id, values, was }, form),
    conflicts.add,
  )
  return (
    <EditContext
      value={{
        ...queued,
        conflicts: conflicts.fields,
        onChange: conflicts.onChange,
        seed: conflicts.seed,
        state,
        subtitle: conflicts.subtitle,
        values,
      }}
    >
      <Stack.Screen options={{ headerShown: false }} />
      <Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal', headerShadowVisible: false }}>{children}</Stack>
    </EditContext>
  )
}
