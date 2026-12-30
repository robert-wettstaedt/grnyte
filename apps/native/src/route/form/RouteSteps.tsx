import { canEditRoute } from '@grnyte/shared/entities/guidebook/route/permissions'
import { usePowerSync, useQuery } from '@powersync/react'
import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { EnteringContext } from '../../forms/edit/state/entering'
import { useEditForm } from '../../forms/edit/state/useEditForm'
import { useEditable } from '../../forms/row/useEditable'
import { useSignedIn } from '../../sync/collections'
import { routeQuery, toEditedRoute, type EditedRouteRow } from './device/editedRoute'
import { readRouteEdit } from './device/openedRoute'
import { saveRoute } from './device/saveRoute'
import { LISTS, replaced, type RouteValues } from './device/values'
import { RouteContext } from './RouteContext'

const NOTHING: RouteValues = {
  description: '',
  firstAscensionists: [],
  firstAscentYear: null,
  gradeFk: null,
  name: '',
  rating: null,
  tags: [],
}

/** The form that edits a route. It holds the changes and the save for all its pages. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its read and save have tests, checked on devices
export function RouteSteps() {
  const db = usePowerSync()
  const { account } = useSignedIn()
  const { id, restore } = useLocalSearchParams<{ id: string; restore?: string }>()
  const [read] = useState(() => readRouteEdit(restore))
  const { row, state } = useEditable(read, id, canEditRoute, 'guidebook')
  const live = useQuery<EditedRouteRow>(...routeQuery(id)).data[0]
  const form = useEditForm<RouteValues>({
    lists: LISTS,
    live: live && toEditedRoute(live),
    refused: row?.refused,
    replaced,
    save: (edit, saving) => saveRoute(db, { account, id, ...edit }, saving),
    seed: row?.values ?? NOTHING,
  })
  return (
    <RouteContext value={{ ...form, row, state }}>
      <EnteringContext value={form.entering}>
        <Stack.Screen options={{ headerShown: false }} />
        <Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal', headerShadowVisible: false }} />
      </EnteringContext>
    </RouteContext>
  )
}
