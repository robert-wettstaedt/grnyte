import type { PickerItem } from '../item'

/** The line below a row's name: why it cannot be picked, else what it is and where it lies. */
export function detailOf({ crumbs, reason }: Pick<PickerItem, 'crumbs' | 'reason'>, word: string): string {
  if (reason) return reason
  return crumbs?.length ? `${word} · ${crumbs.join(' › ')}` : word
}

/** What a screen reader says for a row. */
export const spokenOf = (
  { crumbs = [], reason, title }: Pick<PickerItem, 'crumbs' | 'reason' | 'title'>,
  word: string,
) => [title, word, ...crumbs, reason].filter(Boolean).join(', ')
