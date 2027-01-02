import { useQuery, useStatus } from '@powersync/react'
import { useIsFocused } from 'expo-router'
import { useEffect, useState } from 'react'
import { contributionCount } from '../../sync/native'
import {
  afterAsk,
  askedOf,
  numbersParameters,
  OWN_NUMBERS_SQL,
  shownOf,
  stateFor,
  type OwnNumbers,
  type Shown,
} from './numbers'

/** A climber's sends, hardest grade (`null`: none) and contributions. */
export function useNumbers(account: string): {
  contributions: Shown<number>
  hardest: Shown<null | number>
  sends: Shown<number>
} {
  const state = stateFor(account, useStatus())
  const { data, error, fetchReason } = useQuery<OwnNumbers>(OWN_NUMBERS_SQL, numbersParameters(account, state))
  const person = data[0]?.person ?? undefined
  const held = useContributions(person)
  // Until the new parameters' first result, the row and the error are the previous read's.
  const [row, failed] = fetchReason === 'settings-changed' ? [] : [data[0], error]
  return { contributions: askedOf(state, person, held, failed), ...shownOf(state, row, failed) }
}

/** Asked for when the screen comes into focus and when the connection returns. A failed ask keeps the last number. */
function useContributions(person: number | undefined): Shown<number> {
  const focused = useIsFocused()
  const { connected } = useStatus()
  const [shown, setShown] = useState<Shown<number>>('arriving')
  useEffect(() => {
    if (person == null || !focused) return
    let live = true
    void contributionCount(person).then((count) => {
      if (live) setShown((held) => afterAsk(held, count))
    })
    return () => {
      live = false
    }
  }, [connected, focused, person])
  return shown
}
