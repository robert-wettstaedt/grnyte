import { useState, type ComponentProps } from 'react'
import { AscentEntry } from '../ascent/AscentEntry'
import { PlainEntry } from '../entry/PlainEntry'
import { PlaceEntry } from '../place/PlaceEntry'
import { isAscents, isPlaces, leadsTo, targetOf, type Target } from './target'

interface Props extends ComponentProps<typeof AscentEntry> {
  /** Goes where an entry, or one of its rows, leads. */
  onFollow: (target: Target) => void
}

/** An entry of the feed in the look of its kind. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its rules have tests, its states have stories
export function FeedCard({ onFollow, ...card }: Props) {
  // A quiet edit is one line. One that was more stays so: its last reaction can go while the bubble is open.
  const quiet = card.view.tier === 'compact'
  const [opened, setOpened] = useState(!quiet)
  if (!quiet && !opened) setOpened(true)
  if (isAscents(card.view)) return <AscentEntry {...card} />
  if (opened && isPlaces(card.view))
    return (
      <PlaceEntry
        {...card}
        onOpen={(row) => {
          const target = leadsTo(row)
          if (target) onFollow(target)
        }}
      />
    )
  const target = targetOf(card.view)
  return <PlainEntry {...card} onOpen={target && (() => onFollow(target))} />
}
