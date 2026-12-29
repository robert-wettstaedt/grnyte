import { useEffect, useState } from 'react'
import { Platform } from 'react-native'

/** About what a sheet at half height shows. Android's list is as high as the full one, and would build all of that. */
const FIRST = 4
const STEP = 4
const STEPS = 20
/** Two rows, on either side of the screen. */
const DISTANCE = 130
/** FlashList's own. With none, a list that starts further down shows only its first row at first. */
const BACK = 250

/** How much of a list is built: a few rows at first, then more in steps, or an old phone shows an empty sheet until the
 *  last one is there. In the end about forty rows are ready on either side, so that scrolling builds none. */
// fallow-ignore-next-line complexity -- CRAP only: no hook runner; measured on a phone
export function useBuildUp(id: number, filled: boolean, { back, free }: { back: boolean; free: boolean }) {
  const [now, setNow] = useState({ id, step: 0 })
  if (now.id !== id) setNow({ id, step: 0 })
  useEffect(() => {
    if (!filled || now.step === STEPS) return
    // A task of its own, so that what is built shows and touches are heard in between.
    const wait = setTimeout(() => setNow({ id: now.id, step: now.step + 1 }), 32)
    return () => clearTimeout(wait)
  }, [filled, now])
  return {
    drawDistance: (back ? BACK : 0) + now.step * DISTANCE,
    // One that comes back needs all of them to get there, and one that is scrolled would end too early.
    rows: Platform.OS === 'ios' || back || free || now.step === STEPS ? undefined : FIRST + now.step * STEP,
  }
}
