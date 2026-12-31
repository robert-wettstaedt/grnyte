import { useEffect, useState } from 'react'

/** `value`, once it has stayed true for `ms`; false at once when `value` is false. */
export function useDelayedTrue(value: boolean, ms: number): boolean {
  const [ready, setReady] = useState(false)
  useEffect(() => {
    if (!value) return
    const timer = setTimeout(() => setReady(true), ms)
    return () => {
      clearTimeout(timer)
      setReady(false)
    }
  }, [value, ms])
  return value && ready
}
