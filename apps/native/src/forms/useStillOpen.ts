import { useEffect, useRef } from 'react'

/** Answers whether the form is still on screen, for a save that ends after it was left. */
export function useStillOpen() {
  const open = useRef(true)
  useEffect(() => {
    open.current = true
    return () => {
      open.current = false
    }
  }, [])
  return () => open.current
}
