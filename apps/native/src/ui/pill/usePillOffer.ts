import { createContext, use, useEffect, useId } from 'react'
import type { createPill, PillOffer } from './pill'

export const PillContext = createContext<ReturnType<typeof createPill> | undefined>(undefined)

/** Puts an offer in this screen's pill for as long as it is given and the component is mounted. */
export function usePillOffer(offer: PillOffer | undefined) {
  const pill = use(PillContext)
  if (pill == null) throw new Error('this screen has no pill: its navigator needs screenLayout={pillScreen}')
  const key = useId()
  useEffect(() => pill.offer(key, offer), [key, offer, pill])
  useEffect(() => () => pill.offer(key, undefined), [key, pill])
}
