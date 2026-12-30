import { canEditAscent } from '@grnyte/shared/entities/logbook/ascent/permissions'
import { localIsoDay } from '@grnyte/shared/i18n/relativeTime'
import { usePowerSync, useQuery } from '@powersync/react'
import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { EnteringContext } from '../../forms/edit/state/entering'
import { useEditForm } from '../../forms/edit/state/useEditForm'
import { useEditable } from '../../forms/row/useEditable'
import { m } from '../../paraglide/messages'
import { useSignedIn } from '../../sync/collections'
import { AscentContext } from './AscentContext'
import { ascentQuery, EMPTY, toEditedAscent, type AscentEdit, type EditedAscentRow } from './device/editedAscent'
import { readAscentEdit } from './device/opened'
import { replaced, saveAscent } from './device/saveAscent'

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
  const live = useQuery<EditedAscentRow>(...ascentQuery(id)).data[0]
  const [today] = useState(() => localIsoDay(new Date()))
  const form = useEditForm<AscentEdit>({
    live: live && toEditedAscent(live),
    refused: row?.refused,
    replaced,
    save: (edit, saving) => saveAscent(db, { account, id, ...edit }, saving),
    seed: row?.values ?? EMPTY,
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
      <EnteringContext value={form.entering}>
        <Stack.Screen options={{ headerShown: false }} />
        <Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal', headerShadowVisible: false }} />
      </EnteringContext>
    </AscentContext>
  )
}
