import { startTransition, useRef, useState } from 'react'

/** The group one looks at, the one the list starts at, and the ways to change them. */
export function useGroup(columns: number, query: string) {
  const [active, setActive] = useState(0)
  /** The group the list starts at, and how often it was sent to one. */
  const [start, setStart] = useState({ group: 0, jumps: 0 })
  /** Ahead of `start` until the list sent there is drawn. */
  const asked = useRef(0)
  // Each search starts at the top again, and a turned phone at the group one looks at.
  const [laid, setLaid] = useState({ columns, query })
  if (laid.columns !== columns || laid.query !== query) {
    const group = laid.query === query ? active : 0
    setLaid({ columns, query })
    setActive(group)
    setStart({ ...start, group })
  }
  return {
    active,
    /** At once, as the emoji keyboard does it. As a new list, which is drawn before it shows: scrolled there, the old one
     *  would be empty for a moment. */
    go: (group: number) => {
      setActive(group)
      asked.current += 1
      const next = { group, jumps: asked.current }
      startTransition(() => setStart(next))
    },
    see: (group: number) => {
      // The old list may still be rolling when it is sent somewhere.
      if (asked.current === start.jumps) setActive(group)
    },
    start,
  }
}
