import { perLocale } from '#i18n/perLocale'

/**
 * The comparator every user-visible name list sorts through: in the reader's language, "Route 2" before "Route 10".
 * No `sensitivity: 'base'`: it ties "Cafe" and "Café", and tied names swap places as rows sync in.
 */
export const nameCollator = perLocale((locale) => new Intl.Collator(locale, { numeric: true }))

/**
 * Raw rows by name as {@link nameCollator} orders them, then integer id ascending in either direction. A nameless
 * row's `''` sorts first.
 */
export function sortByName<T extends { name?: null | string }>(
  rows: readonly T[],
  locale: string,
  id: (row: T) => number,
  direction: 'asc' | 'desc' = 'asc',
): T[] {
  const collator = nameCollator(locale)
  const sign = direction === 'desc' ? -1 : 1
  return [...rows].sort((a, b) => sign * collator.compare(a.name ?? '', b.name ?? '') || id(a) - id(b))
}
