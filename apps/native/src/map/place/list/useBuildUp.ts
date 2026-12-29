import { Platform } from 'react-native'
import { useBuildSteps } from '../../../loading/useBuildSteps'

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
  const step = useBuildSteps(id, filled, STEPS)
  return {
    drawDistance: (back ? BACK : 0) + step * DISTANCE,
    // One that comes back needs all of them to get there, and one that is scrolled would end too early.
    rows: Platform.OS === 'ios' || back || free || step === STEPS ? undefined : FIRST + step * STEP,
  }
}
