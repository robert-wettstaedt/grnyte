import { useEffect, useRef, useState } from 'react'

/** Longer than the phone takes to read a group of images. */
export const IMAGE_MS = 300

/** Counts up once the images of the groups so far have had time to load, and again for those that came meanwhile. */
export function useSettled(groups: unknown): number {
  const [settled, setSettled] = useState(0)
  const seen = useRef<unknown>(0)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => {
    if (timer.current != null || seen.current === groups) return
    seen.current = groups
    timer.current = setTimeout(() => {
      timer.current = undefined
      setSettled((count) => count + 1)
    }, IMAGE_MS)
  }, [groups, settled])
  useEffect(() => () => clearTimeout(timer.current), [])
  return settled
}
