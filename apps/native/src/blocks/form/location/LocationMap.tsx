import type { MapFocus } from '@grnyte/shared/map/camera'
import { useQuery } from '@powersync/react'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useHeaderHeight } from 'expo-router/react-navigation'
import { useRef, useState } from 'react'
import { Platform, View } from 'react-native'
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated'
import { FormBar } from '../../../forms/actions/FormBar'
import { spotAt, type Spot } from '../../../forms/edit/edited'
import type { MapHandle } from '../../../map/camera/view'
import { useRegionLayers } from '../../../map/layers/region/useRegionLayers'
import { useMapLayers } from '../../../map/layers/state'
import { useMapLocation } from '../../../map/location/read/LocationProvider'
import { usePlaces } from '../../../map/markers/places/usePlaces'
import { LocationPicker } from '../../../map/picker/LocationPicker'
import { EMPTY } from '../../../map/style'
import { useScheme } from '../../../map/useMapTheme'
import { m } from '../../../paraglide/messages'
import { StatusPill } from '../../../ui/pill/StatusPill'
import { toaster } from '../../../ui/toast/toaster'
import { blockQuery } from '../device/editedBlock'
import { startOf } from './start'

interface Props {
  at: null | Spot
  busy?: boolean
  moved: boolean
  /** Left out where the bar carries the way back. */
  onCancel?: () => void
  /** Done, with the spot that was picked, or nothing when the map was not moved. */
  onDone: (spot: Spot | undefined) => void
  /** A spot was picked: leaving would lose it. */
  onMoved: () => void
  /** Whose pages `layers` and `credits` are. */
  path: 'edit' | 'location'
}

const ALL = { routeBlocks: new Set<number>(), search: '' }
// A read from the device takes no time worth a word.
const LATE = FadeIn.delay(500).duration(150).reduceMotion(ReduceMotion.Never)

/** The page to pick a block's spot on: a bar over the whole map. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its start is tested, the rest checked on devices
export function LocationMap({ at, busy = false, moved, onCancel, onDone, onMoved, path }: Props) {
  const { id } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()
  const header = useHeaderHeight()
  const scheme = useScheme()
  const location = useMapLocation()
  const { hidden, setView } = useMapLayers()
  const regionLayers = useRegionLayers()
  const read = usePlaces(ALL, undefined)
  const [sql, parameters] = blockQuery(id)
  const block = useQuery<{ areaFk: number }>(sql, parameters).data[0]
  const map = useRef<MapHandle>(null)
  // Kept: what comes later must not move the map. It waits for the region layers too: a late one loads the style again.
  const [start, setStart] = useState<MapFocus>()
  if (start == null && read != null && regionLayers != null && block != null)
    setStart(startOf({ ...read, areaId: block.areaFk, pin: at }))

  // fallow-ignore-next-line complexity -- CRAP only: no component runner; checked on devices
  function done() {
    const centre = moved ? map.current?.view()?.center : undefined
    if (centre != null) return onDone(spotAt(centre[0], centre[1], at?.estimated ?? false))
    if (at != null) return onDone(undefined)
    toaster.create({ title: m.parking_mapHint(), type: 'info' })
  }

  return (
    <View pointerEvents={busy ? 'none' : 'auto'} style={{ backgroundColor: EMPTY[scheme], flex: 1 }}>
      <FormBar
        action={{ busy, incomplete: at == null && !moved, label: m.common_done(), onPress: done, saves: true }}
        onCancel={onCancel}
        title={m.blocks_add_setLocationTitle()}
      />
      {start == null || read == null ? (
        <Animated.View entering={LATE} style={{ alignItems: 'center', flex: 1, justifyContent: 'center' }}>
          <StatusPill offer={{ kind: 'syncing' }} />
        </Animated.View>
      ) : (
        <LocationPicker
          hidden={hidden}
          location={location}
          onCredits={() => router.navigate(`/blocks/${id}/${path}/credits`)}
          onLayers={(view) => {
            setView(view)
            router.navigate(`/blocks/${id}/${path}/layers`)
          }}
          onMoved={onMoved}
          places={read.places}
          ref={map}
          regionLayers={regionLayers}
          start={start}
          // Android's bar stands above the map.
          top={Platform.OS === 'ios' ? header : 0}
        />
      )}
    </View>
  )
}
