import type { RegionAccess } from '@grnyte/shared/entities/membership/region/permissions'
import type { AbstractPowerSyncDatabase } from '@powersync/common'
import { usePowerSync, useQuery } from '@powersync/react'
import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { useReader } from '../../account/useReader'
import { useSignedIn } from '../../sync/collections'
import type { Saved, SavingForm } from '../actions/saveQueued'
import { useQueuedSave } from '../actions/useQueuedSave'
import { useConflicts } from '../conflict/useConflicts'
import { useFormRow } from '../row/useFormRow'
import { EditContext } from './EditContext'
import { replaced, type Edited, type EditSave } from './edited'

interface Props<Row extends Edited> {
  canEdit: (access: readonly RegionAccess[], row: Row) => boolean
  /** The row as it is on the device now, by its number or uuid. */
  query: (key: string) => [sql: string, parameters: unknown[]]
  /** The row the form opens with, for `useFormRow`. */
  read: (db: AbstractPowerSyncDatabase, key: string, online: boolean) => Promise<null | Row | undefined>
  save: (db: AbstractPowerSyncDatabase, edit: EditSave, form: SavingForm) => Promise<Saved>
}

/** The form that edits a name and a description, such as an area's. It holds the changes and the save for all its pages. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its reads and saves have tests, checked on devices
export function EditSteps<Row extends Edited>({ canEdit, query, read, save }: Props<Row>) {
  const db = usePowerSync()
  const { account } = useSignedIn()
  const { id } = useLocalSearchParams<{ id: string }>()
  const { access, ready } = useReader()
  const row = useFormRow(read, id, 'map')
  const [changes, setChanges] = useState<Partial<Edited>>({})
  // Once open it stays: the server checks every save, and what is typed would be lost.
  const [opened, setOpened] = useState(false)
  if (!opened && row != null && ready && canEdit(access, row)) setOpened(true)
  const seed = { description: row?.description ?? '', name: row?.name ?? '' }
  const values = { ...seed, ...changes }
  const [sql, parameters] = query(id)
  const live = useQuery<Edited & { pending: null | number }>(sql, parameters).data[0]
  const conflicts = useConflicts<Edited>({
    onChange: (change) => setChanges((current) => ({ ...current, ...change })),
    seed,
    // A write of this device stands there until the server's copy replaces it.
    stored: live == null || live.pending === 1 ? undefined : { description: live.description, name: live.name },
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
        state: opened ? 'ready' : row === null ? 'missing' : row == null || !ready ? 'waiting' : 'denied',
        subtitle: conflicts.subtitle,
        values,
      }}
    >
      <Stack.Screen options={{ headerShown: false }} />
      <Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal', headerShadowVisible: false }} />
    </EditContext>
  )
}
