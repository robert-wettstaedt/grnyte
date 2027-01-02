import type { MapFocus } from '@grnyte/shared/map/camera'
import { useRouter, type Href } from 'expo-router'
import { useHeaderHeight } from 'expo-router/react-navigation'
import { useState, type ComponentProps, type ReactNode, type Ref } from 'react'
import { Platform, View } from 'react-native'
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated'
import type { Bar } from '../../forms/actions/bar'
import { FormBar } from '../../forms/actions/FormBar'
import { StatusPill } from '../../ui/pill/StatusPill'
import type { MapHandle } from '../camera/view'
import { useRegionLayers } from '../layers/region/useRegionLayers'
import { useMapLayers } from '../layers/state'
import { useMapLocation } from '../location/read/LocationProvider'
import { usePlaces } from '../markers/places/usePlaces'
import { EMPTY } from '../style'
import { useScheme } from '../useMapTheme'
import { LocationPicker } from './LocationPicker'

interface Props {
  bar: Bar
  /** The path of the page, whose `layers` and `credits` are its own. */
  base: string
  /** The page takes no touch. */
  busy?: boolean
  /** What lies over the map, such as a card. */
  children?: ReactNode
  picker?: Pick<ComponentProps<typeof LocationPicker>, 'bottom' | 'extra' | 'hint' | 'onMoved' | 'onTap'>
  /** Its `view().center` is the map's middle, as `[lat, long]`. */
  ref?: Ref<MapHandle>
  /** Where the map starts, from what was read. Asked again while it answers nothing. */
  start: (read: NonNullable<ReturnType<typeof usePlaces>>) => MapFocus | undefined
  /** The page lies under another one: its map stops following the reader. */
  still?: boolean
}

const ALL = { routeBlocks: new Set<number>(), search: '' }
// A read from the device takes no time worth a word.
const LATE = FadeIn.delay(500).duration(150).reduceMotion(ReduceMotion.Never)

/** A page with a map under a pin: a bar over the whole map, with the map's layers and credits. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; checked on devices
export function PickerPage({ bar, base, busy = false, children, picker, ref, start: startOf, still = false }: Props) {
  const router = useRouter()
  const header = useHeaderHeight()
  const scheme = useScheme()
  const location = useMapLocation()
  const { hidden, setView } = useMapLayers()
  const regionLayers = useRegionLayers()
  const read = usePlaces(ALL, undefined)
  // Kept: what comes later must not move the map. It waits for the region layers too: a late one loads the style again.
  const [start, setStart] = useState<MapFocus>()
  if (start == null && read != null && regionLayers != null) {
    const focus = startOf(read)
    if (focus != null) setStart(focus)
  }
  return (
    <View pointerEvents={busy ? 'none' : 'auto'} style={{ backgroundColor: EMPTY[scheme], flex: 1 }}>
      <FormBar {...bar} />
      {start == null || read == null ? (
        <Animated.View entering={LATE} style={{ alignItems: 'center', flex: 1, justifyContent: 'center' }}>
          <StatusPill offer={{ kind: 'syncing' }} />
        </Animated.View>
      ) : (
        <LocationPicker
          {...picker}
          hidden={hidden}
          location={still ? { ...location, shown: false } : location}
          onCredits={() => router.navigate(`${base}/credits` as Href)}
          onLayers={(view) => {
            setView(view)
            router.navigate(`${base}/layers` as Href)
          }}
          places={read.places}
          ref={ref}
          regionLayers={regionLayers}
          start={start}
          // Android's bar stands above the map.
          top={Platform.OS === 'ios' ? header : 0}
        />
      )}
      {children}
    </View>
  )
}
