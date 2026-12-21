import { getLocale } from '$lib/paraglide/runtime'
import * as names from '@grnyte/shared/i18n/collator'

/**
 * The shared name comparator in the reader's language. Hoist it out of a long list's comparator, since each call
 * re-runs paraglide's strategy chain; {@link compareNames} is for short lists and chains behind a `||`.
 */
export const nameCollator = (): Intl.Collator => names.nameCollator(getLocale())

/** {@link nameCollator} as a TanStack DB order, so a live query sorts names as every other list does. */
export const byNameOrder = () => ({ compare: nameCollator().compare, direction: 'asc', stringSort: 'custom' }) as const

/** The shared `sortByName` in the reader's language. */
export const sortByName = <T extends { name?: null | string }>(
  rows: readonly T[],
  id: (row: T) => number,
  direction?: 'asc' | 'desc',
): T[] => names.sortByName(rows, getLocale(), id, direction)

/** {@link nameCollator} as a plain comparison, for one-off use. */
export const compareNames = (a: string, b: string): number => nameCollator().compare(a, b)
