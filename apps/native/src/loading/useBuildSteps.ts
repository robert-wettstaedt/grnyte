import { useEffect, useState } from 'react'

/** Counts up to `last` while `on`, for a list that builds its rows a few at a time. Another `id` starts at 0 again;
 *  `start` holds for the first one alone. */
export function useBuildSteps(id: number | string, on: boolean, last: number, start = 0): number {
  const [now, setNow] = useState({ id, step: start })
  if (now.id !== id) setNow({ id, step: 0 })
  useEffect(() => {
    if (!on || now.step === last) return
    // A task of its own, so that what is built shows and touches are heard in between.
    const wait = setTimeout(() => setNow({ id: now.id, step: now.step + 1 }), 32)
    return () => clearTimeout(wait)
  }, [last, now, on])
  return now.step
}
