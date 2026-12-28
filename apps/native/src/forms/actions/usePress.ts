import { useEffect, useEffectEvent, useRef, useState } from 'react'

/** A press that waits for the next render: while JS is busy, the last one does not know the keys typed right before it. */
export function usePress(run: (() => void) | undefined) {
  const [presses, setPresses] = useState(0)
  const answered = useRef(0)
  const answer = useEffectEvent(() => run?.())
  useEffect(() => {
    if (answered.current === presses) return
    answered.current = presses
    answer()
  }, [presses])
  return () => setPresses((count) => count + 1)
}
