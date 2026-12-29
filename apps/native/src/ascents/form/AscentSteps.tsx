import { localIsoDay } from '@grnyte/shared/i18n/relativeTime'
import { usePowerSync } from '@powersync/react'
import { randomUUID } from 'expo-crypto'
import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { useQueuedSave } from '../../forms/actions/useQueuedSave'
import { useFormRow } from '../../forms/row/useFormRow'
import { m } from '../../paraglide/messages'
import { useSignedIn } from '../../sync/collections'
import { AscentContext } from './AscentContext'
import { readAscentRoute } from './device/ascentRoute'
import { logAscent, type AscentValues } from './device/logAscent'

/** The form that logs a new ascent. It holds the values and the save for all its pages. */
export function AscentSteps() {
  const db = usePowerSync()
  const { account } = useSignedIn()
  const { id } = useLocalSearchParams<{ id: string }>()
  const route = useFormRow(readAscentRoute, id, 'guidebook')
  const [today] = useState(() => localIsoDay(new Date()))
  const [first] = useState<AscentValues>({ dateTime: today, gradeFk: null, notes: '', rating: null })
  const [values, setValues] = useState(first)
  const changed = Object.entries(values).some(([name, value]) => value !== first[name as keyof AscentValues])
  // One per form, so that saving again never makes a second ascent.
  const [uuid] = useState(randomUUID)
  const save = useQueuedSave(changed, async (form) => {
    const { type } = values
    if (route == null || type == null) return
    return logAscent(db, { account, routeId: route.id, uuid, values: { ...values, type } }, form)
  })
  return (
    <AscentContext
      value={{
        ...save,
        action: m.routes_log(),
        missing: m.routes_notFound(),
        notesPage: `/routes/${id}/ascents/add/notes`,
        onChange: (change) => setValues((current) => ({ ...current, ...change })),
        route,
        state: route == null ? (route === null ? 'missing' : 'waiting') : 'ready',
        title: m.ascents_form_newTitle(),
        today,
        values,
      }}
    >
      <Stack.Screen options={{ headerShown: false }} />
      <Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal', headerShadowVisible: false }} />
    </AscentContext>
  )
}
