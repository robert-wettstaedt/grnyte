import type { ComponentProps } from 'react'
import { AscentEntry } from '../ascent/AscentEntry'
import { PlainEntry } from '../entry/PlainEntry'
import { isAscents, targetOf, type Target } from './target'

interface Props extends ComponentProps<typeof AscentEntry> {
  /** Goes where an entry about one thing leads. */
  onFollow: (target: Target) => void
}

/** An entry of the feed in the look of its kind. */
export function FeedCard({ onFollow, ...card }: Props) {
  if (isAscents(card.view)) return <AscentEntry {...card} />
  const target = targetOf(card.view)
  return <PlainEntry {...card} onOpen={target && (() => onFollow(target))} />
}
