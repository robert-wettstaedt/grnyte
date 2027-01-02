import type { ReactNode } from 'react'
import { m } from '../../paraglide/messages'
import type { RowTopo } from '../../topo/data/topoQuery'
import { SEPARATOR } from '../group'
import { kindOf, type KindName } from './kind'
import { LinkRow } from './LinkRow'

export interface CardLink {
  /** The line below the name, in place of the kind and `within`. `null` while it loads. */
  detail?: null | string
  /** What stands before the arrow, and the same in words. */
  end?: ReactNode
  key: string
  kind: KindName
  /** Nothing while it loads. */
  name: string | undefined
  /** Android starts selecting by it. */
  onLongPress?: () => void
  onPress: () => void
  /** Nobody knows yet whether there is a photo. */
  photoComing?: boolean
  /** Whether it is ticked, while its list is in select mode: a press ticks it then. `null` where it can get there. */
  selected?: boolean | null
  spoken?: string
  topo?: RowTopo
  /** What it lies in, where the page does not say so. */
  within?: string
}

interface Props {
  /** The heading above says what all of them are: the row says it only to a screen reader. */
  alike?: boolean
  first: boolean
  last: boolean
  link: CardLink
}

/** One link of a card. On iOS the card brings the ground. */
export function CardRow({ alike = false, first, last, link }: Props) {
  const { detail: own, end, key, kind, name, onLongPress, onPress, photoComing, selected, spoken, topo, within } = link
  const { icon, word } = kindOf(kind)
  const what = within ? `${word} ${m.areas_inArea({ name: within })}` : word
  const detail = own === undefined && !alike ? what : own
  return (
    <LinkRow
      bare={SEPARATOR != null}
      detail={detail}
      end={end}
      first={first}
      icon={icon}
      last={last}
      name={name}
      onLongPress={onLongPress}
      onPress={onPress}
      photoComing={photoComing}
      selected={selected}
      spoken={detail === undefined ? [what, spoken].filter(Boolean).join(', ') : spoken}
      testID={`link-${key}`}
      topo={topo}
    />
  )
}
