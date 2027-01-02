import { useEffect, useEffectEvent, useInsertionEffect, useState } from 'react'
import { SLIDE } from '../../../../ui/motion/useLayoutMotion'
import { arrivals, sameKeys } from './arrivals'

interface Now {
  /** Those that came with the last change, while the rows still move. */
  arrived?: ReadonlySet<string>
  id: number
  keys: readonly string[]
}

/** The rows that are new in a visit's list, while the change moves the others. `onChange` hears of every other set of rows
 *  before FlashList places them, and whether they move. */
export function useArrivals(id: number, keys: readonly string[], onChange: (moves: boolean) => void) {
  const [now, setNow] = useState<Now>({ id, keys })
  if (now.id !== id || !sameKeys(now.keys, keys))
    setNow({ arrived: now.id === id ? arrivals(keys, now.keys) : undefined, id, keys })
  // Every change starts the time anew, and after it a row that is only built late neither fades nor slides.
  useEffect(() => {
    if (now.arrived == null) return
    // Not before the slide ends on the native side, or its last bit is a jump.
    const wait = setTimeout(() => setNow({ id: now.id, keys: now.keys }), SLIDE + 100)
    return () => clearTimeout(wait)
  }, [now])
  const change = useEffectEvent(() => onChange(now.arrived != null))
  // An insertion effect, because FlashList's own layout effects run before ours.
  useInsertionEffect(() => change(), [now.keys])
  return now.arrived
}
