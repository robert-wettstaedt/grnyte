import { canEditAscent } from '@grnyte/shared/entities/logbook/ascent/permissions'
import { localIsoDay } from '@grnyte/shared/i18n/relativeTime'
import { usePowerSync, useQuery } from '@powersync/react'
import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { useEditForm } from '../../forms/edit/useEditForm'
import { useEditable } from '../../forms/row/useEditable'
import { m } from '../../paraglide/messages'
import { useSignedIn } from '../../sync/collections'
import { AscentContext } from './AscentContext'
import {
  ascentQuery,
  readEditedAscent,
  toEditedAscent,
  type AscentEdit,
  type EditedAscentRow,
} from './device/editedAscent'
import { replaced, saveAscent } from './device/saveAscent'

const NOTHING: AscentEdit = { dateTime: '', gradeFk: null, notes: '', rating: null, type: 'attempt' }

/** The form that edits an ascent. It holds the changes and the save for all its pages. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its read and save have tests, checked on devices
export function AscentEditSteps() {
  const db = usePowerSync()
  const { account } = useSignedIn()
  const { id } = useLocalSearchParams<{ id: string }>()
  const { row, state } = useEditable(
    readEditedAscent,
    id,
    (access, ascent, reader) => canEditAscent(access, reader, ascent),
    'region_activity',
  )
  const live = useQuery<EditedAscentRow>(...ascentQuery(id)).data[0]
  const [today] = useState(() => localIsoDay(new Date()))
  const form = useEditForm<AscentEdit>({
    live: live && toEditedAscent(live),
    replaced,
    save: (edit, saving) => saveAscent(db, { account, id, ...edit }, saving),
    seed: row?.values ?? NOTHING,
  })
  return (
    <AscentContext
      value={{
        ...form,
        action: m.common_save(),
        missing: m.ascents_notFound(),
        notesPage: `/ascents/${id}/edit/notes`,
        route: row?.route,
        state,
        title: m.ascents_editAscent(),
        today,
      }}
    >
      <Stack.Screen options={{ headerShown: false }} />
      <Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal', headerShadowVisible: false }} />
    </AscentContext>
  )
}
