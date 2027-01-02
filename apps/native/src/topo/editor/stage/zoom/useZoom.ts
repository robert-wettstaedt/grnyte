import { useState } from 'react'
import { useSharedValue, withSpring } from 'react-native-reanimated'
import { useReducedMotion } from '../../../../loading/reducedMotion'
import { FIT, SETTLE } from '../../../../media/viewer/page/zoom'

/** The zoom of the photo, which `ZoomView` moves and `toFit` takes back. */
export function useZoom() {
  const scale = useSharedValue(FIT.scale)
  const x = useSharedValue(FIT.x)
  const y = useSharedValue(FIT.y)
  const still = useReducedMotion()
  const [zoomed, setZoomed] = useState(false)
  const [enlarged, setEnlarged] = useState(false)
  const onZoomed = (next: boolean) => {
    if (!next) setEnlarged(false)
    setZoomed(next)
  }
  return {
    /** Larger than at fit: the original loads and the lines are drawn finer. */
    enlarged: zoomed && enlarged,
    onEnlarged: () => setEnlarged(true),
    onZoomed,
    toFit: () => {
      scale.set(still ? FIT.scale : withSpring(FIT.scale, SETTLE))
      x.set(still ? FIT.x : withSpring(FIT.x, SETTLE))
      y.set(still ? FIT.y : withSpring(FIT.y, SETTLE))
      onZoomed(false)
    },
    values: { scale, x, y },
    zoomed,
  }
}
