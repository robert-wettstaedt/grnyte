import { useEffect, type ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'
import {
  GestureDetector,
  useCompetingGestures,
  useExclusiveGestures,
  usePanGesture,
  usePinchGesture,
  useSimultaneousGestures,
  useTapGesture,
  type ManualGesture,
  type NativeGesture,
} from 'react-native-gesture-handler'
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDecay,
  withSpring,
  type SharedValue,
} from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { leaves, resisted } from './drag'
import {
  doubleTapped,
  FIT,
  fitted,
  inContent,
  pinned,
  reach,
  SETTLE,
  zoomedAbout,
  type Point,
  type Size,
  type Zoom,
} from './zoom'

/** The list that what is zoomed is a page of. */
export type Pages = {
  at: number
  /** The page the first finger is on. */
  held: SharedValue<number | undefined>
  /** `held` while a second finger is on any page: the list then does not scroll, and goes back to it. */
  pinched: SharedValue<number | undefined>
  scroll: NativeGesture
}

/** A finger that does something else than zoom, such as drawing. */
export type ZoomHold = {
  /** Runs beside pinch and pan. Once it is active it takes the touch from the taps. */
  gesture: ManualGesture
  /** While true, no pan moves what is zoomed. */
  held: SharedValue<boolean>
  /** Every tap is for `gesture`: none of two zooms. */
  placing: boolean
}

/** Where what is zoomed is, for whoever draws something by it or moves it. */
export type ZoomValues = { scale: SharedValue<number>; x: SharedValue<number>; y: SharedValue<number> }

type Props = {
  /** Width over height of what is zoomed: its edges are the limit, not the box's. */
  aspect: number | undefined
  box: Size
  children: ReactNode
  /** How far the content is dragged down or up, for the backdrop behind it. */
  drag?: SharedValue<number>
  /** The part around the box's middle that is seen, where something covers the rest: what is zoomed stays inside it. */
  frame?: Size
  /** With it, a double tap goes back to fit at once, from larger and smaller. */
  hold?: ZoomHold
  /** Dragged far or fast enough to go. Left out, nothing is dragged away. */
  onDismiss?: () => void
  /** Larger than fit: `onZoomed` comes with the first touch of a pinch, inward ones too. */
  onEnlarged: () => void
  /** With where it landed in the content at fit, from its middle, and how large the content is. */
  onTap: (point: Point, scale: number) => void
  /** Told when it leaves fit and when it is back. */
  onZoomed: (zoomed: boolean) => void
  /** Left out where nothing scrolls around it. */
  pages?: Pages
  /** The scale something outside draws the whole box at, as above a sheet that has come up: a finger's way is in the window's measure. */
  shrunk?: number
  /** How far a pinch takes it out. Left out, it ends at fit. */
  smallest?: number
  /** Enlarged, the content shows past the box, under what lies over the page. Left out, the box cuts it off. */
  spills?: boolean
  /** Left out, it keeps its own. */
  zoom?: ZoomValues
  /** Off for a notice, which is still dragged and tapped. */
  zoomable: boolean
  zoomed: boolean
}

/** After a throw: a little give at the end. */
const THROWN = { dampingRatio: 0.8, duration: 350 }
const LEAVE = { dampingRatio: 1, duration: 200, overshootClamping: true }

/** A let-go pan carries on, or comes back to `edge`. Not inside the gesture: the compiler lifts it off the UI thread. */
const glide = (at: number, edge: number, velocity: number) => {
  'worklet'
  return Math.abs(at) >= edge
    ? withSpring(Math.sign(at) * edge, { ...THROWN, velocity })
    : withDecay({ clamp: [-edge, edge], rubberBandEffect: true, velocity })
}

/** Pinch, double tap and pan inside `box`, and a vertical drag at fit that dismisses. */
export function ZoomView({
  aspect,
  box,
  children,
  drag: given,
  frame = box,
  hold,
  onDismiss,
  onEnlarged,
  onTap,
  onZoomed,
  pages,
  shrunk = 1,
  smallest,
  spills,
  zoom: shared,
  zoomable,
  zoomed,
}: Props) {
  const ownZoom = { scale: useSharedValue(FIT.scale), x: useSharedValue(FIT.x), y: useSharedValue(FIT.y) }
  const { scale, x, y } = shared ?? ownZoom
  const drawing = hold?.held
  const resets = hold != null
  /** The pan's last move was another gesture's: letting go throws nothing. */
  const idle = useSharedValue(false)
  /** Where the drag was when a finger caught it. */
  const caught = useSharedValue(0)
  const own = useSharedValue(0)
  const drag = given ?? own
  const photo = fitted(box, aspect)
  const at = pages?.at
  const held = pages?.held
  const pinched = pages?.pinched

  // A frame of another size, as above a sheet at another height: what is zoomed stays inside the new edges.
  const { height, width } = frame
  useEffect(() => {
    const now = { height, width }
    const next = pinned({ scale: scale.get(), x: x.get(), y: y.get() }, now, fitted(box, aspect))
    // Only what lies outside: setting a value ends a zoom that is on its way.
    if (next.x !== x.get()) x.set(next.x)
    if (next.y !== y.get()) y.set(next.y)
  }, [aspect, box, height, scale, width, x, y])

  // Pages laid out again mid-drag end it without telling the gesture.
  useEffect(() => () => drag.set(0), [drag])

  const current = (): Zoom => {
    'worklet'
    return { scale: scale.get(), x: x.get(), y: y.get() }
  }
  const place = (next: Zoom) => {
    'worklet'
    scale.set(next.scale)
    x.set(next.x)
    y.set(next.y)
  }
  const released = () => {
    'worklet'
    // Going back takes the next page from under its finger, which cancels its touch while the first is still down.
    if (held?.get() !== at) return
    held?.set(undefined)
    pinched?.set(undefined)
  }
  const middle = (point: Point) => {
    'worklet'
    return { x: point.x - box.width / 2, y: point.y - box.height / 2 }
  }

  // On for a notice too, where it does nothing: a quick one would count as a tap.
  const pinch = usePinchGesture({
    onActivate: () => {
      'worklet'
      if (!zoomable) return
      scheduleOnRN(onZoomed, true)
      // Caught on its way back to fit: stopped there, and already larger.
      place(current())
      if (scale.get() > 1) scheduleOnRN(onEnlarged)
    },
    onFinalize: () => {
      'worklet'
      if (Math.abs(scale.get() - 1) <= 0.01) {
        place(FIT)
        scheduleOnRN(onZoomed, false)
      }
    },
    onTouchesCancel: released,
    // Not `onActivate`: it waits until the fingers have moved apart, and the list scrolls by then.
    onTouchesDown: (event) => {
      'worklet'
      const first = held?.get()
      // The second finger may land on the page that the first one pulls in, which counts its own fingers only.
      // The count is for iOS: two fingers that land together come as one event.
      if (first != null || event.numberOfTouches > 1) pinched?.set(first ?? at)
      if (first == null) held?.set(at)
    },
    // Not `onFinalize`: iOS tells it only of a pinch that began.
    onTouchesUp: (event) => {
      'worklet'
      if (event.numberOfTouches === 0) released()
    },
    onUpdate: (event) => {
      'worklet'
      if (!zoomable) return
      const point = middle({ x: event.focalX, y: event.focalY })
      const zoom = current()
      const next = zoomedAbout(zoom, zoom.scale * event.scaleChange, point, frame, photo, smallest)
      if (zoom.scale <= 1 && next.scale > 1) scheduleOnRN(onEnlarged)
      place(next)
    },
    // Else a list that scrolls already ends the pinch before it starts.
    simultaneousWith: pages?.scroll,
  })

  const pan = usePanGesture({
    averageTouches: true,
    enabled: zoomed,
    onDeactivate: (event) => {
      'worklet'
      if (idle.get()) return
      const limit = reach(scale.get(), frame, photo)
      x.set(glide(x.get(), limit.x, event.velocityX / shrunk))
      y.set(glide(y.get(), limit.y, event.velocityY / shrunk))
    },
    onUpdate: (event) => {
      'worklet'
      const waits = drawing?.get() === true
      idle.set(waits)
      if (waits) return
      const zoom = current()
      // Two fingers pinch as well, which keeps the photo inside its edges.
      if (event.numberOfPointers > 1) {
        place(pinned({ ...zoom, x: zoom.x + event.changeX / shrunk, y: zoom.y + event.changeY / shrunk }, frame, photo))
        return
      }
      const limit = reach(zoom.scale, frame, photo)
      x.set(resisted(zoom.x, event.changeX / shrunk, limit.x))
      y.set(resisted(zoom.y, event.changeY / shrunk, limit.y))
    },
  })

  const dismiss = usePanGesture({
    activeOffsetY: [-12, 12],
    enabled: !zoomed && onDismiss != null,
    failOffsetX: [-12, 12],
    maxPointers: 1,
    onActivate: () => {
      'worklet'
      caught.set(drag.get())
    },
    onDeactivate: (event) => {
      'worklet'
      const moved = drag.get()
      const velocity = event.velocityY
      if (event.canceled || !leaves(moved, velocity)) {
        drag.set(withSpring(0, { ...THROWN, velocity }))
        return
      }
      // Out the way it was thrown, and only then closed: until then a finger can catch it.
      drag.set(
        withSpring(Math.sign(moved) * box.height, { ...LEAVE, velocity }, (finished) => {
          if (finished && onDismiss != null) scheduleOnRN(onDismiss)
        }),
      )
    },
    onUpdate: (event) => {
      'worklet'
      drag.set(caught.get() + event.translationY)
    },
    // A second finger ends the drag and zooms.
    simultaneousWith: pinch,
  })

  const doubleTap = useTapGesture({
    enabled: zoomable && !hold?.placing,
    numberOfTaps: 2,
    onActivate: (event) => {
      'worklet'
      const zoom = current()
      const next = resets && zoom.scale !== FIT.scale ? FIT : doubleTapped(zoom, middle(event), frame, photo)
      scale.set(withSpring(next.scale, SETTLE))
      x.set(withSpring(next.x, SETTLE))
      y.set(withSpring(next.y, SETTLE))
      scheduleOnRN(onZoomed, next.scale > 1)
      if (next.scale > 1) scheduleOnRN(onEnlarged)
    },
  })
  const tap = useTapGesture({
    // A flick is no tap where it ends.
    maxDistance: 10,
    onActivate: (event) => {
      'worklet'
      const zoom = current()
      scheduleOnRN(onTap, inContent(zoom, middle(event)), zoom.scale)
    },
  })

  const gesture = useCompetingGestures(
    useSimultaneousGestures(...(hold == null ? [pinch, pan] : [pinch, pan, hold.gesture])),
    dismiss,
    useExclusiveGestures(doubleTap, tap),
  )
  const moved = useAnimatedStyle(() => ({
    transform: [{ translateX: x.get() }, { translateY: y.get() + drag.get() }, { scale: scale.get() }],
  }))

  return (
    <GestureDetector gesture={gesture}>
      <View collapsable={false} style={[box, !spills && styles.box]}>
        <Animated.View style={[box, moved]}>{children}</Animated.View>
      </View>
    </GestureDetector>
  )
}

const styles = StyleSheet.create({ box: { overflow: 'hidden' } })
