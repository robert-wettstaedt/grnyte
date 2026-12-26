import { useState } from 'react'

/** The value this one replaced, for what leaves as the next arrives. Nothing before the first change. */
export function useBefore<T>(value: T): T | undefined {
  const [seen, setSeen] = useState<{ before?: T; now: T }>({ now: value })
  if (!Object.is(seen.now, value)) setSeen({ before: seen.now, now: value })
  return Object.is(seen.now, value) ? seen.before : seen.now
}
