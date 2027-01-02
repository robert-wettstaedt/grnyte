import { canAddArea } from '@grnyte/shared/entities/guidebook/area/permissions'
import { usePowerSync, useQuery, useStatus } from '@powersync/react'
import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { useReader } from '../../../account/useReader'
import { useNewForm } from '../../../forms/add/useNewForm'
import { useEditable } from '../../../forms/row/useEditable'
import { useShowOnMap } from '../../../map/place/places'
import { useSignedIn } from '../../../sync/collections'
import { essentialsSynced } from '../../../sync/read/essentials'
import { createArea, EMPTY, madeArea, readNewArea, type NewArea } from './device/newArea'
import { regionChoice, type Region } from './device/regionChoice'
import { shownState } from './device/shownState'
import { NewAreaContext } from './NewAreaContext'

/** The form that adds an area, under the area `id` or at the top of a region. It holds the values and the save for all its pages. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its reads and saves have tests, checked on devices
export function NewAreaSteps() {
  const db = usePowerSync()
  const { account } = useSignedIn()
  const { id, regionFk, restore } = useLocalSearchParams<{ id?: string; regionFk?: string; restore?: string }>()
  // Once: a later page of the form has no `restore`, and another function reads again.
  const [read] = useState(() => readNewArea(restore, id == null))
  const { row, state } = useEditable(
    read,
    id ?? '',
    (access, { parent }) => parent == null || canAddArea(access, parent),
  )
  const { access, ready } = useReader()
  const synced = essentialsSynced(useStatus())
  const regions = useQuery<Region>('select nid, name from regions order by name')
  const refused = row?.refused
  // Once: a later page of the form has no `regionFk` either.
  const [linked] = useState(() => (regionFk == null ? undefined : Number(regionFk)))
  const choice = regionChoice(regions.data, access, refused?.values.regionFk ?? linked)
  const parent = row?.parent
  // A region that left the list since it was picked: the menu comes back empty, never another region in its place.
  const lost = (picked: number | undefined) => picked != null && !choice.options.some(({ nid }) => nid === picked)
  // Shown and saved by one rule.
  const chosen = (picked: number | undefined) =>
    picked == null ? choice.preselected : lost(picked) ? undefined : picked
  const showOnMap = useShowOnMap()
  const form = useNewForm<NewArea>({
    empty: EMPTY,
    leave: async (uuid) => {
      const made = await madeArea(db, uuid)
      return made == null ? undefined : () => showOnMap(made, uuid)
    },
    refused,
    save: (uuid, values) => (saving) => {
      const regionFk = parent?.regionFk ?? chosen(values.regionFk)
      return createArea(db, { account, parent: parent?.id, regionFk, uuid, values }, saving)
    },
  })
  // Once open it stays: memberships arrive row by row, and what is typed would be lost.
  const [opened, setOpened] = useState(false)
  const placed = parent != null || choice.options.length > 0
  if (!opened && state === 'ready' && placed) setOpened(true)
  const line = lost(form.values.regionFk) ? undefined : choice.line
  const region = regions.data.length > 1 ? regions.data.find(({ nid }) => nid === parent?.regionFk)?.name : undefined
  const place = parent
    ? ({ kind: 'area', name: parent.name, region } as const)
    : line == null
      ? undefined
      : ({ kind: 'region', name: line } as const)
  return (
    <NewAreaContext
      value={{
        ...form,
        descriptionPage: id == null ? '/areas/add/description' : `/areas/${id}/add/description`,
        place,
        regions: parent == null && line == null ? choice.options : undefined,
        state: shownState(state, {
          known: ready && synced && !regions.isLoading,
          opened,
          sector: parent?.type === 'sector',
        }),
        subtitle: form.subtitle,
        values: { ...form.values, regionFk: chosen(form.values.regionFk) },
      }}
    >
      <Stack.Screen options={{ headerShown: false }} />
      <Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal', headerShadowVisible: false }} />
    </NewAreaContext>
  )
}
