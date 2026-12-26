import { m } from '../../paraglide/messages'
import type { Ascent } from '../ascent'

export type Item = { ascent: Ascent; first: boolean; key: string; last: boolean } | { heading: string; key: string }

const rows = (ascents: readonly Ascent[]): Item[] =>
  ascents.map((ascent, index) => ({ ascent, first: index === 0, key: ascent.uuid, last: index === ascents.length - 1 }))

const section = (ascents: readonly Ascent[], heading: string, key: string): Item[] =>
  ascents.length === 0 ? [] : [{ heading, key }, ...rows(ascents)]

/** The list's lines: the reader's own ascents, then everybody else's, each under a heading. */
export const listItems = (mine: readonly Ascent[], community: readonly Ascent[]): Item[] => [
  ...section(mine, m.ascents_yourLogbook(), 'mine'),
  ...section(community, `${m.ascents_community()} · ${community.length}`, 'community'),
]
