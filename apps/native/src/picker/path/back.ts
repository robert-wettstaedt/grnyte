import type { Crumb } from '../item'

/** What Android's back does inside the picker: end a search, else go up to a level, else nothing of its own. */
export function backStep(query: string, path: readonly Crumb[] | undefined): 'search' | Crumb | undefined {
  if (query !== '') return 'search'
  return path?.[path.length - 2]
}
