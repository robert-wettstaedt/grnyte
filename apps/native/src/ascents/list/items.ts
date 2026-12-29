import { m } from '../../paraglide/messages'
import type { Ascent } from '../ascent'

export type AscentItem<A extends Ascent = Ascent> =
  { ascent: A; first: boolean; key: string; last: boolean } | { heading: string; key: string }

const rows = <A extends Ascent>(ascents: readonly A[]): AscentItem<A>[] =>
  ascents.map((ascent, index) => ({ ascent, first: index === 0, key: ascent.uuid, last: index === ascents.length - 1 }))

/** The ascents under their heading, or neither. */
export const section = <A extends Ascent>(ascents: readonly A[], heading: string, key: string): AscentItem<A>[] =>
  ascents.length === 0 ? [] : [{ heading, key }, ...rows(ascents)]

/** The lines of a route's list: the reader's own ascents, then everybody else's, each under a heading. */
export const routeItems = (mine: readonly Ascent[], community: readonly Ascent[]): AscentItem[] => [
  ...section(mine, m.ascents_yourLogbook(), 'mine'),
  ...section(community, `${m.ascents_community()} · ${community.length}`, 'community'),
]
