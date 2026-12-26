import { startTransition, useRef, useState } from 'react'

/** The group one looks at, the one the list starts at, and the ways to change them. */
export function useGroup(columns: number, query: string) {
  /** `group` is the one the list starts at, and `jumps` how often it was sent to one. In one state: React plays the
   *  scrolls it had skipped again, which would undo a new search's start if that were set apart from them. */
  const [at, setAt] = useState({ active: 0, columns, group: 0, jumps: 0, query })
  /** Ahead of `at.jumps` until the list sent there is drawn. */
  const asked = useRef(0)
  // Each search starts at the top again, and a turned phone at the group one looks at.
  if (at.columns !== columns || at.query !== query) {
    const group = at.query === query ? at.active : 0
    setAt({ ...at, active: group, columns, group, query })
  }
  // With the search and the columns it was seen in: `now` can still hold those of a search that was erased before it showed.
  const look = (group: number) =>
    setAt((now) =>
      now.query === query && now.columns === columns && now.active === group
        ? now
        : { ...now, active: group, columns, query },
    )
  return {
    active: at.active,
    /** At once, as the emoji keyboard does it. As a new list, which is drawn before it shows: scrolled there, the old one
     *  would be empty for a moment. */
    go: (group: number) => {
      look(group)
      asked.current += 1
      const jumps = asked.current
      startTransition(() => setAt((now) => ({ ...now, group, jumps })))
    },
    see: (group: number) => {
      // The old list may still be rolling when it is sent somewhere.
      if (asked.current === at.jumps) look(group)
    },
    start: at,
  }
}
