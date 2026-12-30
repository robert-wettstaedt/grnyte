import { useEffect, useState } from 'react'

/** As long as the rows slide apart for a choice, in ms. The largest text size has the longest way: 500 is too short there. */
export const SLIDE = 800

/** Whether a form's `choices` stand in place. While its rows slide, iOS gives no row the height of a new text. */
export function useRested(choices: number) {
  const [rested, setRested] = useState(0)
  useEffect(() => {
    const sliding = setTimeout(() => setRested(choices), SLIDE)
    return () => clearTimeout(sliding)
  }, [choices])
  return rested === choices
}
