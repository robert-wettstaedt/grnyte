import { useEffect, useState } from 'react'

/** Longer than the map takes to lay a new symbol out and fade it in: about 0.3 s each on a phone. */
const SYMBOL_MS = 650

/** `value`, as it was until a new symbol for it has had time to fade in. */
export function useTrailing<T>(value: T): T {
  const [late, setLate] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setLate(value), SYMBOL_MS)
    return () => clearTimeout(timer)
  }, [value])
  return late
}
