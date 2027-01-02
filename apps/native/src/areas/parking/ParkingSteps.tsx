import { canAddParking } from '@grnyte/shared/entities/guidebook/area/permissions'
import { Stack, useLocalSearchParams, useRouter, type Href } from 'expo-router'
import { useState } from 'react'
import { Platform } from 'react-native'
import { spotAt } from '../../forms/edit/edited'
import { useEditable } from '../../forms/row/useEditable'
import { useServerSave } from '../../forms/server/useServerSave'
import { useFormCheck } from '../../forms/useFormCheck'
import { MAP_PAGE } from '../../map/picker/page'
import { useMapSheet } from '../../map/sheet/useMapSheet'
import { useSignedIn } from '../../sync/collections'
import { readEditedArea } from '../form/device/editedArea'
import { ParkingContext } from './parkingForm'
import { fromSpot, parkingArgs, type Point } from './path'

/** The form that adds a parking spot to a sector: it holds the spot, the path and the save for both its pages. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its rules are path.test.ts; checked on devices
export function ParkingSteps() {
  const router = useRouter()
  const { lists } = useMapSheet()
  const { write } = useSignedIn()
  const { id } = useLocalSearchParams<{ id: string }>()
  const { row, state } = useEditable(readEditedArea, id, canAddParking)
  const [points, setPoints] = useState<readonly Point[]>([])
  const [moved, setMoved] = useState(false)
  const spot = points.length === 0 ? null : spotAt(points[0][0], points[0][1], false)
  const { busy, cancel, refusal, submit } = useServerSave({
    changed: moved,
    onSaved: (_, finish) => finish(),
    save: async () =>
      row == null || points.length === 0 ? undefined : write('areas.addParking', parkingArgs(row.id, points)),
  })
  // Shows a refusal: no field here has its name.
  useFormCheck(undefined, refusal)
  return (
    <ParkingContext
      value={{
        areaId: row?.nid,
        busy,
        cancel,
        moved,
        onMoved: () => setMoved(true),
        onPlaced: (placed) => {
          // Nothing was picked anew: the path's start stays.
          if (placed != null) setPoints(fromSpot(points, placed))
          else if (spot == null) return
          router.navigate(`/areas/${id}/parking/edit/path` as Href)
        },
        onPoints: setPoints,
        points,
        save: () => void submit(),
        sectorless: row != null && row.type !== 'sector',
        spot,
        state,
      }}
    >
      <Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal' }}>
        <Stack.Screen name="index" options={MAP_PAGE} />
        {/* On iOS a drag from the edge moves the map, not the page. */}
        <Stack.Screen name="path" options={{ ...MAP_PAGE, gestureEnabled: Platform.OS !== 'ios' }} />
        <Stack.Screen name="layers" options={{ ...lists, headerShown: false }} />
        <Stack.Screen name="credits" options={{ ...lists, headerShown: false }} />
      </Stack>
    </ParkingContext>
  )
}
