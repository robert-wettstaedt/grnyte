import { useState } from 'react'

/** Whether the last change of `index` went down. */
export function useEasier(index: number) {
  const [last, setLast] = useState({ easier: false, index })
  if (last.index !== index) setLast({ easier: index < last.index, index })
  return last.easier
}
