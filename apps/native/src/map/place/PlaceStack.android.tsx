import { useIsFocused } from 'expo-router'
import { useEffect, useEffectEvent, useLayoutEffect, useRef } from 'react'
import { Animated, BackHandler, useAnimatedValue } from 'react-native'
import { useReducedMotion } from '../../loading/reducedMotion'
import { springTo } from '../../ui/motion/useSpring'
import { PlacePage } from './body/PlacePage'
import { usePlacesOpen } from './places'
import type { PlaceStackProps } from './PlaceStack'

/** How far a place comes in from the side. */
const SHIFT = 48

/** The place in front, on one page that stays: Material's sheet drags with the first list it finds and never looks for
 *  another, so the list of a second page could not be moved. */
export function PlaceStack({ background, onBack, visits }: PlaceStackProps) {
  const { history, select, selection } = usePlacesOpen()
  // Selecting ends first. Asked here: a second listener would run before or after this one by when each was added.
  const goBack = useEffectEvent(() => (selection ? select(undefined) : onBack()))
  // Only while the map's screen is the one in front: a form over it has its own way back.
  const focused = useIsFocused()
  // What shows it stays after it has closed, and would keep the reader in the app.
  const open = history.visits.length > 0
  const listens = focused && open
  useEffect(() => {
    if (!listens) return
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      goBack()
      return true
    })
    return () => listener.remove()
  }, [listens])

  const visit = visits[visits.length - 1] ?? { id: 0, key: '' }
  const { id, key } = visit
  const still = useReducedMotion()
  /** From -1, before the place, or 1, behind it, to 0. */
  const side = useAnimatedValue(0)
  const last = useRef(id)
  useLayoutEffect(() => {
    if (last.current === id) return
    side.setValue(id > last.current ? 1 : -1)
    last.current = id
    springTo(side, 0, still).start()
  }, [id, side, still])

  return (
    <Animated.View
      style={{
        backgroundColor: background,
        flex: 1,
        opacity: side.interpolate({ inputRange: [-1, 0, 1], outputRange: [0, 1, 0] }),
        transform: [{ translateX: Animated.multiply(side, SHIFT) }],
      }}
    >
      {key !== '' && <PlacePage current visit={visit} />}
    </Animated.View>
  )
}
