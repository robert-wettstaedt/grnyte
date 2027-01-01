import { useEffect, useEffectEvent, useState } from 'react'
import type { Sight } from '../../camera/view'
import type { Scheme } from '../layout/features'
import type { Place } from '../places/places'
import { begin, FADE_MS, LAYOUT, STAGES, type Fading } from './stages'
import { waitFor } from './wait'

const AT_REST = { set: 0, stage: 'done', turn: 0 } as const

/** The places to draw, and those that fade: markers that come or go, as MapLibre itself swaps them at once.
 *  `isShown` answers whether the map draws the tiles of a new set. */
export function useFading(scheme: Scheme, sight: () => Sight, isShown: (fading: Fading) => Promise<boolean>) {
  const [fading, setFading] = useState<Fading>()
  const show = (places: Place[]) => {
    const { box, zoom } = sight()
    setFading((last) => begin(last, places, scheme, zoom, box))
  }

  const ask = useEffectEvent(() => (fading == null ? Promise.resolve(true) : isShown(fading)))
  // A set that takes the place of a waiting one keeps stage and turn: the wait starts again for it.
  const { set, stage, turn } = fading ?? AT_REST
  useEffect(() => {
    if (stage === 'done') return
    const next = STAGES[STAGES.indexOf(stage) + 1]
    const go = () => setFading((last) => last && { ...last, stage: next })
    if (stage === 'ready') return waitFor(ask, go, LAYOUT)
    const timer = setTimeout(go, FADE_MS)
    return () => clearTimeout(timer)
  }, [set, stage, turn])
  return { fading, show }
}
