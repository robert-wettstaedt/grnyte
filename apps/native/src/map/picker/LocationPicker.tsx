import type { MapFocus } from '@grnyte/shared/map/camera'
import type { MapLayer } from '@grnyte/shared/map/layers/stored'
import { useRef, useState, type Ref } from 'react'
import { StyleSheet, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { m } from '../../paraglide/messages'
import { SWAP } from '../../ui/motion/useLayoutMotion'
import { StatusPill } from '../../ui/pill/StatusPill'
import type { MapHandle } from '../camera/view'
import type { LayerView } from '../layers/entries'
import type { MapLocation } from '../location/read/useLocation'
import { MarkerMap } from '../markers/MarkerMap'
import type { Place } from '../markers/places/places'
import { Pin } from './Pin'

interface Props {
  hidden?: ReadonlySet<string>
  location: MapLocation
  onCredits: () => void
  /** Shows the layers button. */
  onLayers?: (view: LayerView) => void
  /** The reader moved the map for the first time: what the pin shows is their choice from now on. */
  onMoved: () => void
  places: Place[]
  /** Its `view().center` is the spot the pin shows. */
  ref?: Ref<MapHandle>
  regionLayers?: MapLayer[]
  /** The saved location, or what to look at without one. Read once: show the picker only when it is known. */
  start: MapFocus
  /** Points at the top that a bar covers. */
  top?: number
}

/** A map to pick a spot on: it moves under a pin that stays in the middle. */
export function LocationPicker({ onMoved, top = 0, ...map }: Props) {
  const [moved, setMoved] = useState(false)
  const [moving, setMoving] = useState(false)
  // Several events can arrive before the next render.
  const told = useRef(false)
  return (
    <View style={{ flex: 1 }}>
      <MarkerMap
        {...map}
        aim={{
          onMoved: () => {
            if (told.current) return
            told.current = true
            setMoved(true)
            onMoved()
          },
          onMoving: setMoving,
        }}
        margins={[top, 40, 80, 40]}
      />
      <Pin lifted={moving} />
      {!moved && (
        <Animated.View exiting={SWAP.exiting} style={[styles.hint, { top: top + 12 }]}>
          <StatusPill offer={{ kind: 'hint', label: m.parking_mapHint() }} />
        </Animated.View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  hint: { alignSelf: 'center', marginHorizontal: 16, pointerEvents: 'none', position: 'absolute' },
})
