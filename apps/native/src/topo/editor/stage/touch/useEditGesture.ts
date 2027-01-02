import { GestureStateManager, useManualGesture, type GestureTouchEvent } from 'react-native-gesture-handler'
import { cancelAnimation, useSharedValue, type SharedValue } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { FIT, inContent, type Point, type Size } from '../../../../media/viewer/page/zoom'
import type { ZoomHold, ZoomValues } from '../../../../media/viewer/page/ZoomView'
import { grabbed, type Grab, type Targets } from './targets'
import type { Finger } from './useStrokes'

/** Less than this is a tap, in dp on the screen. */
const SLOP = 4

const fingerAt = (touch: Point, box: Size, scale: number, x: number, y: number): Finger => {
  'worklet'
  const on = { x: touch.x - box.width / 2, y: touch.y - box.height / 2 }
  return { on, photo: inContent({ scale, x, y }, on) }
}

/** One finger that draws on what `ZoomView` zooms. A touch that takes hold of nothing is left to pan, pinch and the taps. */
export function useEditGesture({
  box,
  enabled,
  onGrab,
  onLift,
  onMove,
  onStop,
  placing,
  shrunk,
  targets,
  zoom,
  zoomed,
}: {
  box: Size
  enabled: boolean
  onGrab: (grab: Grab, finger: Finger, scale: number) => void
  onLift: (finger: Finger, moved: boolean) => void
  onMove: (finger: Finger) => void
  onStop: () => void
  placing: boolean
  /** The scale the whole stage is drawn at. */
  shrunk: number
  targets: SharedValue<Targets>
  zoom: ZoomValues
  /** The photo is not at fit, or on its way there. */
  zoomed: boolean
}): ZoomHold {
  const held = useSharedValue(false)
  const grab = useSharedValue<Grab | undefined>(undefined)
  const from = useSharedValue<Point>({ x: 0, y: 0 })
  const moved = useSharedValue(false)
  // No finger is taken until all are up. Not by failing: Android then forgets the fingers that are still down.
  const out = useSharedValue(false)
  const active = useSharedValue(false)
  const { scale, x, y } = zoom

  const stop = () => {
    'worklet'
    if (!held.get()) return
    held.set(false)
    scheduleOnRN(onStop)
  }

  const gesture = useManualGesture({
    enabled,
    onFinalize: () => {
      'worklet'
      out.set(false)
      active.set(false)
      stop()
    },
    onTouchesCancel: stop,
    onTouchesDown: (event: GestureTouchEvent) => {
      'worklet'
      // Two fingers that land together come as one event on iOS, and as two on Android.
      if (event.numberOfTouches > 1 || out.get()) {
        stop()
        out.set(true)
        return
      }
      // A photo on its way to fit is taken as there, and is put there once the finger holds something.
      const at = zoomed ? { scale: scale.get(), x: x.get(), y: y.get() } : FIT
      const finger = fingerAt(event.allTouches[0], box, at.scale, at.x, at.y)
      const seen = at.scale * shrunk
      const taken = grabbed(targets.get(), finger.photo, seen)
      if (taken == null) {
        out.set(true)
        return
      }
      // One that still glides would land the point beside where it was shown.
      cancelAnimation(scale)
      cancelAnimation(x)
      cancelAnimation(y)
      if (!zoomed) {
        scale.set(FIT.scale)
        x.set(FIT.x)
        y.set(FIT.y)
      }
      held.set(true)
      moved.set(false)
      grab.set(taken)
      from.set(finger.on)
      // The line waits for a move, or a double tap on it would not zoom.
      if (taken.kind !== 'line') {
        active.set(true)
        GestureStateManager.activate(event.handlerTag)
      }
      scheduleOnRN(onGrab, taken, finger, seen)
    },
    onTouchesMove: (event: GestureTouchEvent) => {
      'worklet'
      if (!held.get()) return
      const finger = fingerAt(event.allTouches[0], box, scale.get(), x.get(), y.get())
      if (!moved.get()) {
        const way = Math.hypot(finger.on.x - from.get().x, finger.on.y - from.get().y) * shrunk
        const kind = grab.get()?.kind
        if (way < SLOP && kind !== 'place') return
        moved.set(true)
        if (kind === 'line') {
          active.set(true)
          GestureStateManager.activate(event.handlerTag)
        }
      }
      scheduleOnRN(onMove, finger)
    },
    onTouchesUp: (event: GestureTouchEvent) => {
      'worklet'
      if (!held.get()) {
        if (event.numberOfTouches > 0) return
        if (active.get()) GestureStateManager.deactivate(event.handlerTag)
        else GestureStateManager.fail(event.handlerTag)
        return
      }
      held.set(false)
      scheduleOnRN(onLift, fingerAt(event.changedTouches[0], box, scale.get(), x.get(), y.get()), moved.get())
      if (grab.get()?.kind === 'line' && !moved.get()) GestureStateManager.fail(event.handlerTag)
      else GestureStateManager.deactivate(event.handlerTag)
    },
  })
  return { gesture, held, placing }
}
