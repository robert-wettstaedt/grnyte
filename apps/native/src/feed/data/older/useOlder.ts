import { useStatus } from '@powersync/react'
import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { AppState } from 'react-native'
import { olderEvents } from '../../../sync/native'
import { isOffline } from '../../../sync/read/offline'
import type { FeedQuestion } from '../feed'
import { againQuestion, moreQuestion, moved, withAgain, withMore, type Held } from './older'
import type { Row } from './place'

const NONE: readonly Row[] = []

/**
 * The feed's entries below the device's last one, from the app server, a page at a time. `device`: the device's rows,
 * the same array while none changed. `question`: what narrows the feed, as the device's statement has it.
 */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its rules have tests, checked on devices
export function useOlder(device: readonly Row[], question: FeedQuestion) {
  const offline = isOffline(useStatus())
  const [held, setHeld] = useState<Held>({ device, epoch: 0 })
  const [reading, setReading] = useState(false)
  /** Why a page did not come, and the `epoch` of the list that asked for it. */
  const [refused, setRefused] = useState<{ epoch: number; problem: 'failed' | 'offline' }>()
  const [wasOffline, setWasOffline] = useState(offline)
  const [stale, setStale] = useState(0)
  const [fresh, setFresh] = useState(0)
  const turns = useRef({ again: 0, stale: 0 })

  // Set while rendering, so that no frame shows a gap or a row twice.
  const under = moved(held, device)
  if (under !== held) setHeld(under)
  const problem = refused?.epoch === held.epoch ? refused.problem : undefined
  if (wasOffline !== offline) {
    setWasOffline(offline)
    if (!offline) setRefused(undefined)
  }

  /** From now on what is below counts as stale. Answers the number that `fresh` reaches once it was read again. */
  const refresh = () => {
    const turn = ++turns.current.stale
    setStale(turn)
    return turn
  }

  /** Reads what is below again. A failure changes nothing: the next reason to ask does. */
  // fallow-ignore-next-line complexity -- CRAP only: no component runner; its rules have tests, checked on devices
  const again = useEffectEvent(async () => {
    const { below, device: above, epoch } = held
    const from = above.at(-1)
    if (below == null || below.rows.length === 0 || from == null) return
    const asked = againQuestion(question, from, below.rows.length)
    const turn = ++turns.current.again
    const answer = await olderEvents(asked)
    if ('problem' in answer || turn !== turns.current.again) return
    setFresh(stale)
    setHeld((now) => withAgain(now, epoch, answer.rows, asked))
  })
  const returned = useEffectEvent(refresh)

  const end = device.at(-1)
  // Also once the first page is there: the device's end may have moved while it was asked.
  const asked = held.below != null
  useEffect(() => void again(), [asked, end?.createdAt, end?.id, offline, stale])
  useEffect(() => {
    const listening = AppState.addEventListener('change', (state) => {
      if (state === 'active') returned()
    })
    return () => listening.remove()
  }, [])

  // fallow-ignore-next-line complexity -- CRAP only: no component runner; its rules have tests, checked on devices
  const more = async () => {
    const bottom = held.below?.rows.at(-1) ?? end
    if (reading || bottom == null) return
    const asked = moreQuestion(question, bottom)
    const { epoch } = held
    setReading(true)
    setRefused(undefined)
    const answer = await olderEvents(asked)
    setReading(false)
    if ('problem' in answer) return setRefused({ epoch, problem: answer.problem })
    setHeld((now) => withMore(now, epoch, answer.rows, asked, device))
  }

  return {
    /** The server was asked: from now on it says where the list ends. */
    asked,
    /** The number of the last `refresh` that what is below has been read again for. */
    // With nothing below there is nothing to read again.
    fresh: held.below == null || held.below.rows.length === 0 ? stale : fresh,
    /** One more page. */
    loadMore: () => void more(),
    more: held.below?.more ?? true,
    /** The device is offline, as far as it knows. */
    offline,
    /** Why the last page did not come. A failure while offline is the missing connection. */
    problem: problem === 'failed' && offline ? 'offline' : problem,
    reading,
    refresh,
    rows: held.below?.rows ?? NONE,
  }
}
