// fallow-ignore-file unused-file -- useFeed.ts, which imports it, has no page before #1578, which removes this line
import { usePowerSync } from '@powersync/react'
import { useState } from 'react'
import { useSignedIn } from '../../sync/collections'
import { saveReaction } from './save'
import { inTurn, refused, saved, stillWished, wished, type Wish, type Wishes } from './wishes'

/** What the reader wants on the events, each from the tap until the feed's read has read the save back. */
export function useWishes({ answered, retry }: { answered: boolean; retry: () => void }) {
  const db = usePowerSync()
  const { account } = useSignedIn()
  const [held, setWishes] = useState<Wishes>(new Map())
  const [saveInTurn] = useState(inTurn)

  const wishes = answered ? stillWished(held) : held
  // Set while rendering, so that no frame shows the state before it.
  if (wishes !== held) setWishes(wishes)

  return {
    /** Holds `emoji` on an event from now on, or none. Shows at once. */
    react: (eventId: number, emoji: string | undefined): Promise<void> => {
      const wish: Wish = { emoji }
      setWishes((now) => wished(now, eventId, wish))
      return saveInTurn(eventId, () => saveReaction(db, account, eventId, emoji)).then(
        () => {
          // Together, so that the next answer is one read after the save.
          setWishes((now) => saved(now, eventId, wish))
          retry()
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
