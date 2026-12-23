import { useEffect, useState } from 'react'
import type { Scheme } from '../layout/features'
import type { Place } from '../places/places'
import { begin, LASTS, STAGES, type Fading } from './stages'

/** The places to draw, and those that fade: markers that come or go, as MapLibre itself swaps them at once. */
export function useFading(scheme: Scheme, zoomNow: () => number | undefined) {
  const [fading, setFading] = useState<Fading>()
  const show = (places: Place[]) => {
    const zoom = zoomNow()
    setFading((last) => begin(last, places, scheme, zoom))
  }

  const stage = fading?.stage ?? 'done'
  const turn = fading?.turn
  useEffect(() => {
    if (stage === 'done') return
    const next = STAGES[STAGES.indexOf(stage) + 1]
    const timer = setTimeout(() => setFading((last) => last && { ...last, stage: next }), LASTS[stage])
    return () => clearTimeout(timer)
  }, [stage, turn])
  return { fading, show }
}
