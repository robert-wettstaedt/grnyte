import { localIsoDay } from '@grnyte/shared/i18n/relativeTime'
import { usePowerSync } from '@powersync/react'
import { randomUUID } from 'expo-crypto'
import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { useQueuedSave } from '../../forms/actions/useQueuedSave'
import { useFormRow } from '../../forms/row/useFormRow'
import { useSignedIn } from '../../sync/collections'
import { AscentContext } from './AscentContext'
import { readAscentRoute } from './device/ascentRoute'
import { logAscent, type AscentValues } from './device/logAscent'

/** The form that logs a new ascent. It holds the values and the save for all its pages. */
export function AscentSteps() {
  const db = usePowerSync()
  const { account } = useSignedIn()
  const route = useFormRow(readAscentRoute, useLocalSearchParams<{ id: string }>().id, 'guidebook')
  const [today] = useState(() => localIsoDay(new Date()))
  const [first] = useState<AscentValues>({ date: today, notes: '' })
  const [values, setValues] = useState(first)
  const changed = Object.entries(values).some(([name, value]) => value !== first[name as keyof AscentValues])
  // One per form, so that saving again never makes a second ascent.
  const [uuid] = useState(randomUUID)
  const save = useQueuedSave(changed, async (form) => {
    const { date, type } = values
    if (date == null || route == null || type == null) return
    return logAscent(db, { account, routeId: route.id, uuid, values: { ...values, date, type } }, form)
  })
  return (
    <AscentContext
      value={{
        ...save,
        onChange: (change) => setValues((current) => ({ ...current, ...change })),
        route,
        today,
        values,
      }}
    >
      <Stack.Screen options={{ headerShown: false }} />
      <Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal', headerShadowVisible: false }} />
    </AscentContext>
  )
}
