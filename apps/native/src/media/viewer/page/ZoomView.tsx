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
import { doubleTapped, FIT, fitted, pinned, reach, zoomedAbout, type Point, type Size, type Zoom } from './zoom'

type Props = {
  /** Width over height of what is zoomed: its edges are the limit, not the box's. */
  aspect: number | undefined
  box: Size
  children: ReactNode
  /** How far the content is dragged down or up, for the backdrop behind it. */
  drag: SharedValue<number>
  /** Dragged far or fast enough to go. */
  onDismiss: () => void
  /** Larger than fit: `onZoomed` comes with the first touch of a pinch, inward ones too. */
  onEnlarged: () => void
  onTap: () => void
  /** Told when it leaves fit and when it is back. */
  onZoomed: (zoomed: boolean) => void
  /** Off for a notice, which is still dragged and tapped. */
  zoomable: boolean
  zoomed: boolean
}

const SETTLE = { dampingRatio: 1, duration: 350 }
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
  drag,
  onDismiss,
  onEnlarged,
  onTap,
  onZoomed,
  zoomable,
  zoomed,
}: Props) {
  const scale = useSharedValue(FIT.scale)
  const x = useSharedValue(FIT.x)
  const y = useSharedValue(FIT.y)
  /** Where the drag was when a finger caught it. */
  const caught = useSharedValue(0)
  const photo = fitted(box, aspect)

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
  const middle = (point: Point) => {
    'worklet'
    return { x: point.x - box.width / 2, y: point.y - box.height / 2 }
  }

  // On for a notice too, where it does nothing: a quick one would count as a tap.
  const pinch = usePinchGesture({
    onActivate: () => {
      'worklet'
      if (!zoomable) return
      // At once, so the pages behind the fingers stop scrolling.
      scheduleOnRN(onZoomed, true)
      // Caught on its way back to fit: stopped there, and already larger.
      place(current())
      if (scale.get() > 1) scheduleOnRN(onEnlarged)
    },
    onFinalize: () => {
      'worklet'
      if (scale.get() <= 1.01) {
        place(FIT)
        scheduleOnRN(onZoomed, false)
      }
    },
    onUpdate: (event) => {
      'worklet'
      if (!zoomable) return
      const point = middle({ x: event.focalX, y: event.focalY })
      const held = current()
      const next = zoomedAbout(held, held.scale * event.scaleChange, point, box, photo)
      if (held.scale <= 1 && next.scale > 1) scheduleOnRN(onEnlarged)
      place(next)
    },
  })

  const pan = usePanGesture({
    averageTouches: true,
    enabled: zoomed,
    onDeactivate: (event) => {
      'worklet'
      const limit = reach(scale.get(), box, photo)
      x.set(glide(x.get(), limit.x, event.velocityX))
      y.set(glide(y.get(), limit.y, event.velocityY))
    },
    onUpdate: (event) => {
      'worklet'
      const held = current()
      // Two fingers pinch as well, which keeps the photo inside its edges.
      if (event.numberOfPointers > 1) {
        place(pinned({ ...held, x: held.x + event.changeX, y: held.y + event.changeY }, box, photo))
        return
      }
      const limit = reach(held.scale, box, photo)
      x.set(resisted(held.x, event.changeX, limit.x))
      y.set(resisted(held.y, event.changeY, limit.y))
    },
  })

  const dismiss = usePanGesture({
    activeOffsetY: [-12, 12],
    enabled: !zoomed,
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
          if (finished) scheduleOnRN(onDismiss)
        }),
      )
    },
    onUpdate: (event) => {
      'worklet'
      drag.set(caught.get() + event.translationY)
    },
  })

  const doubleTap = useTapGesture({
    enabled: zoomable,
    numberOfTaps: 2,
    onActivate: (event) => {
      'worklet'
      const next = doubleTapped(current(), middle(event), box, photo)
      scale.set(withSpring(next.scale, SETTLE))
      x.set(withSpring(next.x, SETTLE))
      y.set(withSpring(next.y, SETTLE))
      scheduleOnRN(onZoomed, next.scale > 1)
      if (next.scale > 1) scheduleOnRN(onEnlarged)
    },
  })
  const tap = useTapGesture({
    onActivate: () => {
      'worklet'
      scheduleOnRN(onTap)
    },
  })

  const gesture = useCompetingGestures(
    useSimultaneousGestures(pinch, pan),
    dismiss,
    useExclusiveGestures(doubleTap, tap),
  )
  const moved = useAnimatedStyle(() => ({
    transform: [{ translateX: x.get() }, { translateY: y.get() + drag.get() }, { scale: scale.get() }],
  }))

  return (
    <GestureDetector gesture={gesture}>
      <View collapsable={false} style={[box, styles.box]}>
        <Animated.View style={[box, moved]}>{children}</Animated.View>
      </View>
    </GestureDetector>
  )
}

const styles = StyleSheet.create({ box: { overflow: 'hidden' } })
