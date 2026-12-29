import { canEditAscent } from '@grnyte/shared/entities/logbook/ascent/permissions'
import { localIsoDay } from '@grnyte/shared/i18n/relativeTime'
import { usePowerSync, useQuery } from '@powersync/react'
import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { useEditForm } from '../../forms/edit/useEditForm'
import { saveAgain } from '../../forms/refused/keptRefusal'
import { useReopened } from '../../forms/refused/useReopened'
import { useEditable } from '../../forms/row/useEditable'
import { m } from '../../paraglide/messages'
import { useSignedIn } from '../../sync/collections'
import { AscentContext } from './AscentContext'
import { ascentQuery, toEditedAscent, type AscentEdit, type EditedAscentRow } from './device/editedAscent'
import { readAscentEdit } from './device/opened'
import { replaced, saveAscent } from './device/saveAscent'

const NOTHING: AscentEdit = { dateTime: '', gradeFk: null, notes: '', rating: null, type: 'attempt' }

/** The form that edits an ascent. It holds the changes and the save for all its pages. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its read and save have tests, checked on devices
export function AscentEditSteps() {
  const db = usePowerSync()
  const { account } = useSignedIn()
  const { id, restore } = useLocalSearchParams<{ id: string; restore?: string }>()
  const [read] = useState(() => readAscentEdit(restore))
  const { row, state } = useEditable(
    read,
    id,
    (access, ascent, reader) => canEditAscent(access, reader, ascent),
    'region_activity',
  )
  const refused = row?.refused
  const live = useQuery<EditedAscentRow>(...ascentQuery(id)).data[0]
  const [today] = useState(() => localIsoDay(new Date()))
  const form = useEditForm<AscentEdit>({
    live: live && toEditedAscent(live),
    refused: refused?.form,
    replaced,
    save: (edit, form) =>
      saveAgain(
        db,
        { account, refusal: refused?.refusal },
        (saving) => saveAscent(db, { account, id, ...edit }, saving),
        form,
      ),
    seed: row?.values ?? NOTHING,
  })
  const reopened = useReopened(form, refused?.reason)
  return (
    <AscentContext
      value={{
        ...form,
        ...reopened,
        action: m.common_save(),
        missing: m.ascents_notFound(),
        notesPage: `/ascents/${id}/edit/notes`,
        route: row?.route,
        state,
        subtitle: form.subtitle ?? reopened.subtitle,
        title: m.ascents_editAscent(),
        today,
      }}
    >
      <Stack.Screen options={{ headerShown: false }} />
      <Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal', headerShadowVisible: false }} />
    </AscentContext>
  )
}
