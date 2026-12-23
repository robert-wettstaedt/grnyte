/** Previous and next between sibling entities. Each caller draws it in its own layout. */
export interface SheetNav {
  next: { href: string; label: string }
  position: number
  prev: { href: string; label: string }
  total: number
}

interface Sibling {
  id: number
  name: string
}

/**
 * Previous and next over an ordered sibling list; both ends wrap. Null with fewer than two siblings, or while
 * the current one is not in the list yet, so callers can clear the nav.
 */
export function toSheetNav(
  siblings: null | readonly Sibling[] | undefined,
  currentId: null | number | undefined,
  href: (id: number) => string,
): null | SheetNav {
  if (siblings == null || currentId == null || siblings.length < 2) return null

  const i = siblings.findIndex((sibling) => sibling.id === currentId)
  if (i < 0) return null

  const n = siblings.length
  const prev = siblings[(i - 1 + n) % n]
  const next = siblings[(i + 1) % n]
  return {
    next: { href: href(next.id), label: next.name },
    position: i + 1,
    prev: { href: href(prev.id), label: prev.name },
    total: n,
  }
}
