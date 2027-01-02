import type { CardLink } from '../../../ui/kind/CardRow'
import { cardLink, type CardOptions } from '../cardLink'
import type { RouteRow } from '../routes'
import { waitingLink } from './waitingLink'

/** Every route of a list as a row, in the list's order. One that is not read yet keeps its place under the same key, so
 *  its row takes the placeholder's place without a fade. */
export function listLinks(ids: readonly number[], rows: readonly RouteRow[], options: CardOptions): CardLink[] {
  const byId = new Map(rows.map((row) => [row.id, row]))
  return ids.map((id) => {
    const row = byId.get(id)
    return row ? cardLink(row, options) : waitingLink(`route-${id}`)
  })
}
