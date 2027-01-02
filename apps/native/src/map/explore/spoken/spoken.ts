import { m } from '../../../paraglide/messages'
import { RESULTS, type History } from '../../place/history/history'
import type { useResults } from '../results/useResults'

/** What a screen reader hears of the search: '' while there is nothing to say, `undefined` once the search is over. */
export function spokenOf(
  { pending, results, search = '', state }: ReturnType<typeof useResults>,
  { typing, visits }: Pick<History, 'visits'> & { typing: boolean },
): string | undefined {
  // An emptied field ends a search too.
  if (state === 'recents' || (!typing && visits[0]?.key !== RESULTS)) return undefined
  // A place opened from the results speaks for itself.
  if (pending || (!typing && visits.at(-1)?.key !== RESULTS)) return ''
  if (state === 'results') return m.search_resultCount({ count: results.length })
  // On the page of the results the notice speaks for itself.
  return state === 'none' && typing ? m.search_noResults({ query: search }) : ''
}
