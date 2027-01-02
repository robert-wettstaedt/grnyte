import type { MergeKind } from '@grnyte/shared/entities/guidebook/merge/sides'
import { usePowerSync } from '@powersync/react'
import { useEffect, useEffectEvent, useState } from 'react'
import { useSynced } from '../../sync/read/useSynced'
import type { Pair } from '../MergeContext'
import { readCounts, type Counted, type Gone } from './preview'

/** An answer, with what it was asked for. */
interface Read {
  counts?: Counted
  failed: boolean
  pair: Pair
  refused: object | undefined
  tries: number
}

interface Save {
  busy: boolean
  refusal: object | undefined
}

/** What the merge of this pair carries over: `undefined` while it is counted. It counts again after each refusal,
 *  or the next press would send what was just refused. `onGone`: a side is no longer there. */
// fallow-ignore-next-line complexity -- CRAP only: no hook runner; what it reads has tests, checked on devices
export function useCounts(
  kind: MergeKind,
  pair: Pair | undefined,
  { busy, refusal }: Save,
  onGone: (side: Gone) => void,
) {
  const db = usePowerSync()
  const guidebook = useSynced('guidebook')
  const activity = useSynced('region_activity')
  const [tries, setTries] = useState(0)
  // The next press clears the refusal, but not the counts that followed it.
  const [refused, setRefused] = useState(refusal)
  if (refusal != null && refusal !== refused) setRefused(refusal)
  const gone = useEffectEvent(onGone)
  const [read, setRead] = useState<Read>()
  // An older answer is not one: in the render that asks anew its counts are out of date already.
  const fresh = read?.pair === pair && read?.refused === refused && read?.tries === tries ? read : undefined
  const counted = fresh != null
  // During a save the source has left the device already.
  const wait = busy || !guidebook || !activity
  useEffect(() => {
    if (pair == null || counted || wait) return
    let live = true
    const answer = (found: Pick<Read, 'counts' | 'failed'>) => {
      if (live) setRead({ pair, refused, tries, ...found })
    }
    readCounts(db, { kind, sourceId: pair.source.id, survivorId: pair.survivor.id }, refused != null)
      .then((counts) => {
        if (typeof counts !== 'string') answer({ counts, failed: false })
        else if (live) gone(counts)
      })
      .catch((cause: unknown) => {
        console.error('[merge] counts unread', cause)
        answer({ failed: true })
      })
    return () => {
      live = false
    }
  }, [counted, db, kind, pair, refused, tries, wait])
  return { counts: fresh?.counts, failed: fresh?.failed ?? false, retry: () => setTries((count) => count + 1) }
}
