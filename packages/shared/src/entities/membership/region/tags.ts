/**
 * The vocabulary route tags started out as, before regions owned their own. Every region that
 * existed when they became region-based was frozen at its real list by migration 0089, so this is
 * only what a region created afterwards starts with.
 *
 * And only until that region edits a tag: the first edit writes the whole list back, so changing
 * this array never reaches a region that has touched its tags.
 */
export const DEFAULT_TAGS: readonly string[] = Object.freeze([
  'SD',
  'benchmark',
  'defined',
  'high',
  'project',
  'trav-l-r',
  'trav-r-l',
])

/** Every tag of several regions as one sorted list. Deduped: two regions using the same word would give a keyed
 *  list the same key twice. */
export const allTags = (lists: readonly (readonly string[])[]): string[] => [...new Set(lists.flat())].sort()

/** The tags in a region's stored settings. `exact` is false when something stored could not be read, so a screen must
 *  not write the list back. */
export function readTags(stored: unknown): { exact: boolean; tags: string[] } {
  // Absent means nothing configured, so the defaults; unreadable means unknown, so nothing: this list is what a
  // route write is checked against. Copied: one `push` downstream would rewrite the defaults for everyone.
  if (stored === undefined) return { exact: true, tags: [...DEFAULT_TAGS] }
  if (!Array.isArray(stored)) return { exact: false, tags: [] }
  // Per entry: one unusable tag must not cost the others.
  const tags = stored.filter((tag) => typeof tag === 'string')
  return { exact: tags.length === stored.length, tags }
}
