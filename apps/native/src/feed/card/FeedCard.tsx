import type { ComponentProps } from 'react'
import { AscentEntry } from '../ascent/AscentEntry'
import { EditEntry } from '../entry/edit/EditEntry'
import { PlainEntry } from '../entry/PlainEntry'
import { PlaceEntry } from '../place/PlaceEntry'
import { isAscents, isPlaces, leadsTo, targetOf, type Target } from './target'

interface Props extends Omit<ComponentProps<typeof AscentEntry>, 'closes'> {
  /** The last of its list: no line below it. */
  last?: boolean
  /** Goes where an entry, or one of its rows, leads. */
  onFollow: (target: Target) => void
}

/** An entry of the feed in the look of its kind. */
export function FeedCard({ last, onFollow, ...card }: Props) {
  const { now, view } = card
  const target = targetOf(view)
  return (
    <EditEntry last={last} now={now} view={view}>
      {(closes) =>
        isAscents(view) ? (
          <AscentEntry {...card} closes={closes} />
        ) : isPlaces(view) ? (
          <PlaceEntry
            {...card}
            closes={closes}
            onOpen={(row) => {
              const to = leadsTo(row)
              if (to) onFollow(to)
            }}
          />
        ) : (
          <PlainEntry {...card} closes={closes} onOpen={target && (() => onFollow(target))} />
        )
      }
    </EditEntry>
  )
}
