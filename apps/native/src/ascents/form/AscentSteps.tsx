import { localIsoDay } from '@grnyte/shared/i18n/relativeTime'
import { usePowerSync } from '@powersync/react'
import { randomUUID } from 'expo-crypto'
import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { useQueuedSave } from '../../forms/actions/useQueuedSave'
import { saveAgain } from '../../forms/refused/keptRefusal'
import { useReopened } from '../../forms/refused/useReopened'
import { useFormRow } from '../../forms/row/useFormRow'
import { m } from '../../paraglide/messages'
import { useSignedIn } from '../../sync/collections'
import { AscentContext } from './AscentContext'
import { EMPTY } from './device/editedAscent'
import { logAscent, type AscentValues } from './device/logAscent'
import { readNewAscent } from './device/opened'

/** The form that logs a new ascent. It holds the values and the save for all its pages. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its read and save have tests, checked on devices
export function AscentSteps() {
  const db = usePowerSync()
  const { account } = useSignedIn()
  const { id, restore } = useLocalSearchParams<{ id: string; restore?: string }>()
  const [read] = useState(() => readNewAscent(restore))
  const row = useFormRow(read, id, 'guidebook')
  const refused = row?.refused
  const [today] = useState(() => localIsoDay(new Date()))
  const [changes, setChanges] = useState<Partial<AscentValues>>({})
  const opened: AscentValues = refused?.values ?? { ...EMPTY, dateTime: today, type: undefined }
  const values = { ...opened, ...changes }
  const changed = Object.entries(changes).some(([name, value]) => value !== opened[name as keyof AscentValues])
  // One per form, so that saving again never makes a second ascent.
  const [fresh] = useState(randomUUID)
  // fallow-ignore-next-line complexity -- CRAP only: no component runner; `logAscent` and `saveAgain` have the tests
  const save = useQueuedSave(changed, async (form) => {
    const { type } = values
    if (row == null || type == null) return
    const ascent = { account, routeId: row.route.id, uuid: refused?.uuid ?? fresh, values: { ...values, type } }
    return saveAgain(db, { account, refusal: refused?.refusal }, (saving) => logAscent(db, ascent, saving), form)
  })
  const reopened = useReopened(save, refused?.reason)
  return (
    <AscentContext
      value={{
        ...save,
        ...reopened,
        action: m.routes_log(),
        missing: m.routes_notFound(),
        notesPage: `/routes/${id}/ascents/add/notes`,
        onChange: (change) => setChanges((current) => ({ ...current, ...change })),
        route: row?.route,
        title: m.ascents_form_newTitle(),
        today,
        ...(row == null ? { state: row === null ? 'missing' : 'waiting' } : { state: 'ready', values }),
      }}
    >
      <Stack.Screen options={{ headerShown: false }} />
      <Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal', headerShadowVisible: false }} />
    </AscentContext>
  )
}
