import type { ReactNode } from 'react'
import { m } from '../../paraglide/messages'
import type { RowTopo } from '../../topo/data/topoQuery'
import { SEPARATOR } from '../group'
import { kindOf, type KindName } from './kind'
import { LinkRow } from './LinkRow'

export interface CardLink {
  /** What stands before the arrow, and the same in words. */
  end?: ReactNode
  key: string
  kind: KindName
  name: string
  onPress: () => void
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
  const { end, key, kind, name, onPress, spoken, topo, within } = link
  const { icon, word } = kindOf(kind)
  const detail = within ? `${word} ${m.areas_inArea({ name: within })}` : word
  return (
    <LinkRow
      bare={SEPARATOR != null}
      detail={alike ? undefined : detail}
      end={end}
      first={first}
      icon={icon}
      last={last}
      name={name}
      onPress={onPress}
      spoken={alike ? [detail, spoken].filter(Boolean).join(', ') : spoken}
      testID={`link-${key}`}
      topo={topo}
    />
  )
}
