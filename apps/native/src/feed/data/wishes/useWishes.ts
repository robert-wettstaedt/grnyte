import { answerOf } from '@grnyte/shared/queue/queue'
import { usePowerSync } from '@powersync/react'
import { useState } from 'react'
import { useSignedIn } from '../../../sync/collections'
import { saveReaction } from '../save'
import { inTurn, refused, saved, sent, stillBelow, stillWished, wished, type Wish, type Wishes } from './wishes'

/** A write made offline is answered late. Past this the wish stays until the feed is left. */
const ANSWER_WAIT_MS = 3_600_000

interface Read {
  answered: boolean
  retry: () => void
}
/** The entries the server answers: `fresh` is the last `refresh` it has read them again for. */
interface ServerRead {
  fresh: number
  refresh: () => number
}
/** What a tap asks for. `alsoOn`: the other events of the row. `held`: whether the device holds all of them. `shown`:
 *  the reader's emoji on an event as the feed shows it. */
interface Tap {
  alsoOn?: readonly number[]
  emoji: string | undefined
  eventId: number
  held: boolean
  shown: (eventId: number) => string | undefined
}

/** What the reader wants on the events, each from the tap until a read of the feed has read the save back. */
export function useWishes({ answered, retry }: Read, { fresh, refresh }: ServerRead) {
  const db = usePowerSync()
  const { account } = useSignedIn()
  const [held, setWishes] = useState<Wishes>(new Map())
  const [saveInTurn] = useState(inTurn)

  const wishes = stillBelow(answered ? stillWished(held) : held, fresh)
  // Set while rendering, so that no frame shows the state before it.
  if (wishes !== held) setWishes(wishes)

  return {
    /** Holds the emoji on an event from now on, or none, and none on those in `alsoOn`. Shows at once. */
    react: (tap: Tap): Promise<void> => {
      const { eventId } = tap
      const wish: Wish = { emoji: tap.emoji }
      setWishes((now) => wished(now, eventId, wish))
      return saveInTurn(eventId, () => saveReaction(db, account, eventId, tap.emoji, tap.alsoOn, tap.shown)).then(
        (ids) => {
          // Together, so that the next answer is one read after the save.
          if (tap.held) setWishes((now) => saved(now, eventId, wish))
          retry()
          if (tap.held) return
          // Not awaited: the device has no row to show, so only the server's answer to the writes ends the wish.
          void Promise.all(ids.map((id) => answerOf(db, id, ANSWER_WAIT_MS))).then((answers) => {
            if (answers.some((answer) => answer == null)) return
            const after = refresh()
            setWishes((now) => sent(now, eventId, wish, after))
          })
        },
        (error: unknown) => {
          setWishes((now) => refused(now, eventId, wish))
          throw error
        },
      )
    },
    wishes,
  }
}
