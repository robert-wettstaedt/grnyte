import { canEditArea } from '@grnyte/shared/entities/guidebook/area/permissions'
import { usePowerSync, useQuery } from '@powersync/react'
import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { useReader } from '../../account/useReader'
import { useQueuedSave } from '../../forms/actions/useQueuedSave'
import { useConflicts } from '../../forms/conflict/useConflicts'
import { useFormRow } from '../../forms/row/useFormRow'
import { useSignedIn } from '../../sync/collections'
import { AreaContext } from './AreaContext'
import { areaQuery, readEditedArea, type AreaRow } from './device/editedArea'
import { replaced, saveArea, type AreaValues } from './device/saveArea'

/** The form that edits an area or a sector. It holds the changes and the save for all its pages. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its read and save have tests, checked on devices
export function AreaSteps() {
  const db = usePowerSync()
  const { account } = useSignedIn()
  const { id } = useLocalSearchParams<{ id: string }>()
  const { access, ready } = useReader()
  const area = useFormRow(readEditedArea, id, 'map')
  const [changes, setChanges] = useState<Partial<AreaValues>>({})
  // Once open it stays: the server checks every save, and what is typed would be lost.
  const [opened, setOpened] = useState(false)
  if (!opened && area != null && ready && canEditArea(access, area)) setOpened(true)
  const seed = { description: area?.description ?? '', name: area?.name ?? '' }
  const values = { ...seed, ...changes }
  const [sql, parameters] = areaQuery(id)
  const live = useQuery<AreaRow>(sql, parameters).data[0]
  const conflicts = useConflicts<AreaValues>({
    onChange: (change) => setChanges((current) => ({ ...current, ...change })),
    seed,
    // A write of this device stands there until the server's copy replaces it.
    stored: live == null || live.pending === 1 ? undefined : { description: live.description, name: live.name },
    values,
  })
  const was = { ...replaced(conflicts.seed, values), ...conflicts.asked }
  const save = useQueuedSave(
    Object.keys(was).length > 0,
    (form) => saveArea(db, { account, id, values, was }, form),
    conflicts.add,
  )
  return (
    <AreaContext
      value={{
        ...save,
        conflicts: conflicts.fields,
        onChange: conflicts.onChange,
        state: opened ? 'ready' : area === null ? 'missing' : area == null || !ready ? 'waiting' : 'denied',
        subtitle: conflicts.subtitle,
        values,
      }}
    >
      <Stack.Screen options={{ headerShown: false }} />
      <Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal', headerShadowVisible: false }} />
    </AreaContext>
  )
}
