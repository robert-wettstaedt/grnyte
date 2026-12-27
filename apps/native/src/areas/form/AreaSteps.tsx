import { canEditArea } from '@grnyte/shared/entities/guidebook/area/permissions'
import { usePowerSync } from '@powersync/react'
import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { useReader } from '../../account/useReader'
import { useQueuedSave } from '../../forms/actions/useQueuedSave'
import { useFormRow } from '../../forms/row/useFormRow'
import { useSignedIn } from '../../sync/collections'
import { AreaContext } from './AreaContext'
import { readEditedArea } from './device/editedArea'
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
  const save = useQueuedSave(Object.keys(replaced(seed, values)).length > 0, (form) =>
    saveArea(db, { account, id, seed, values }, form),
  )
  return (
    <AreaContext
      value={{
        ...save,
        onChange: (change) => setChanges((current) => ({ ...current, ...change })),
        state: opened ? 'ready' : area === null ? 'missing' : area == null || !ready ? 'waiting' : 'denied',
        values,
      }}
    >
      <Stack.Screen options={{ headerShown: false }} />
      <Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal', headerShadowVisible: false }} />
    </AreaContext>
  )
}
