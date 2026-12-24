import { useEffect, useState, type ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler'
import Animated, { useAnimatedReaction, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated'
import { SafeAreaInsetsContext, useSafeAreaInsets } from 'react-native-safe-area-context'
import { scheduleOnRN } from 'react-native-worklets'
import { SheetHandle } from '../../map/place/sheet/SheetHandle'
import type { Size } from '../../media/viewer/page/zoom'
import { FLOATING, heightsOf, held, HIGHEST, MIDDLE, moved, nextOf, restOf, roomAbove, shownAbove } from './heights'
import { SheetGround } from './SheetGround'

/** How much of what stands above still shows when the bar goes. */
const GONE = 0.9

export type SheetParts = {
  /** What stands above the sheet or beside the panel, laid out in `box`. Above a sheet that has come up, only `seen`
   *  of it shows, around its middle and in its own measure. */
  above: (box: Size, seen?: Size) => ReactNode
  /** Width over height of the picture above, which just fits its room. */
  aspect: number | undefined
  /** The list. `padding` is how much of it lies below the window's edge. */
  children: (padding: number) => ReactNode
  /** A bar that floats under the picture, which leaves it room. `gone` once the sheet has started for its full height. */
  floating?: (gone: boolean) => ReactNode
}

/** Without bounce: what it moves is a photo that is resized with it. */
const SETTLE = { dampingRatio: 1, duration: 350 }
/** Below the window's edge, so a sheet pulled past its top shows no gap. */
const SLACK = 200
const CORNER = 28
/** The strip the sheet is dragged by, and all of it that shows at its lowest: a finger high, around the handle. */
const GRIP = 48
/** The widest it gets, centred: both platforms keep a sheet narrow in a wide window, so its rows stay readable. */
const WIDEST = 640

/** The sheet at the bottom of `window`, and above it the room it leaves, which follows it under the finger. */
export function SheetOver({ above, aspect, children, floating, window }: SheetParts & { window: Size }) {
  const insets = useSafeAreaInsets()
  const { bottom } = insets
  const [rest, setRest] = useState(MIDDLE)
  const heights = heightsOf(GRIP, { bottom, height: window.height, top: 0 })
  const target = heights[rest]
  const height = useSharedValue(target)
  /** Where it is going, so a let-go sheet is not started a second time without its speed. */
  const aim = useSharedValue(target)
  const caught = useSharedValue(0)
  const width = Math.min(window.width, WIDEST)
  const kept = floating == null ? 0 : FLOATING
  // Laid out once, for the lowest sheet. At every other height it is moved and scaled: no layout to lag behind and flicker.
  const box = { height: Math.max(0, roomAbove(heights, heights[0], window.height) - kept), width: window.width }
  const room = Math.max(0, roomAbove(heights, target, window.height) - kept)
  const shrunk = moved(box, room, aspect).scale || 1
  const seen = { height: room / shrunk, width: box.width / shrunk }

  useEffect(() => {
    if (aim.get() === target) return
    aim.set(target)
    height.set(withSpring(target, SETTLE))
  }, [aim, height, target])

  const pan = usePanGesture({
    activeOffsetY: [-8, 8],
    onActivate: () => {
      'worklet'
      caught.set(height.get())
    },
    onDeactivate: (event) => {
      'worklet'
      const to = restOf(heights, height.get(), -event.velocityY / 1000)
      aim.set(heights[to])
      height.set(withSpring(heights[to], { ...SETTLE, velocity: -event.velocityY }))
      scheduleOnRN(setRest, to)
    },
    onUpdate: (event) => {
      'worklet'
      height.set(held(heights, caught.get() - event.translationY))
    },
  })

  const fit = useAnimatedStyle(() => {
    const { scale, translateY } = moved(box, roomAbove(heights, height.get(), window.height) - kept, aspect)
    // Gone under the full sheet: its ground is not solid, and a photo at fit would show through the rows.
    return { opacity: shownAbove(heights, height.get()), transform: [{ translateY }, { scale }] }
  })
  // Beside a sheet narrower than the window it would stand out from behind the full one, so it leaves with the photo.
  // The bar takes itself away: Liquid Glass breaks under an opacity from here.
  const [gone, setGone] = useState(false)
  useAnimatedReaction(
    () => shownAbove(heights, height.get()) < GONE,
    (now, was) => {
      if (now !== was) scheduleOnRN(setGone, now)
    },
  )
  const lifted = useAnimatedStyle(() => ({
    transform: [{ translateY: roomAbove(heights, height.get(), window.height) - window.height }],
  }))
  const sheet = useAnimatedStyle(() => ({ transform: [{ translateY: heights[HIGHEST] - height.get() }] }))
  // At its lowest, nothing of the list shows in the bottom inset.
  const list = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.max(0, (height.get() - heights[0]) / 24)) }))

  return (
    <>
      <Animated.View style={[box, fit]}>{above(box, seen)}</Animated.View>
      {floating != null && (
        <Animated.View pointerEvents="box-none" style={[StyleSheet.absoluteFill, lifted]}>
          {/* It stands on the sheet, not on the window's edge. */}
          <SafeAreaInsetsContext.Provider value={{ ...insets, bottom: 0 }}>
            {floating(gone)}
          </SafeAreaInsetsContext.Provider>
        </Animated.View>
      )}
      <Animated.View
        style={[
          styles.sheet,
          { bottom: -SLACK, height: heights[HIGHEST] + SLACK, left: (window.width - width) / 2, width },
          sheet,
        ]}
        testID="detailsSheet"
      >
        <SheetGround style={styles.ground}>
          <GestureDetector gesture={pan}>
            <View collapsable={false} style={styles.grip}>
              <SheetHandle lowered={rest === 0} onPress={() => setRest(nextOf)} />
            </View>
          </GestureDetector>
          <Animated.View style={[styles.list, list]}>
            {children(heights[HIGHEST] - target + SLACK + bottom)}
          </Animated.View>
        </SheetGround>
      </Animated.View>
    </>
  )
}

const styles = StyleSheet.create({
  grip: { height: GRIP },
  ground: { borderTopLeftRadius: CORNER, borderTopRightRadius: CORNER, flex: 1, overflow: 'hidden' },
  list: { flex: 1 },
  sheet: { position: 'absolute' },
})
