import { createContext, use } from 'react'

export const BarInsetContext = createContext(0)

/** The room a scrolling page in a tab leaves free at the bottom of its content, for the system bar and the pill. */
export function useBarInset(): number {
  return use(BarInsetContext)
}
