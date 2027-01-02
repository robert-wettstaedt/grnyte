import { useRead } from '../../../sync/read/useRead'
import { comparing, NOTHING_SQL } from '../../rows'
import { follow, followed, type Followed, type History } from './history'

const ROWS = (table: 'areas' | 'blocks', kind: Followed['kind']) =>
  `select '${kind}' as kind, id, nid from ${table}
    where nid in (select value from json_each(?1)) or id in (select value from json_each(?2))`
const SQL = `${ROWS('areas', 'area')} union all ${ROWS('blocks', 'block')}`
const SAME = comparing<Followed>('id', 'kind', 'nid')

/** The history with its places made on this device on their rows' numbers of now. The same one while nothing changed. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; `follow` has tests, checked on devices
export function useFollowed(history: History): History {
  const { numbers, uuids } = followed(history)
  const watched = numbers.length + uuids.length > 0
  // An answer for the visits of before would take a new visit's uuid away: `answered` waits for this one.
  const read = useRead<Followed>(
    watched ? SQL : NOTHING_SQL,
    watched ? [JSON.stringify(numbers), JSON.stringify(uuids)] : [],
    true,
    SAME,
  )
  return watched && read.answered ? follow(history, read.data) : history
}
