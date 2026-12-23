import type { ParsedRouteFilter, RouteFilter } from '@grnyte/shared/map/explore/filter'
import { createContext, useContext, useState, type ReactNode } from 'react'
import { useExplore } from '../state'
import { withPart } from './edit'

export type GradeBounds = Pick<RouteFilter, 'maxGrade' | 'minGrade'>

interface Draft {
  range: GradeBounds
  /** The draft without its grade range, the same object while only the range moves: its routes are not read again. */
  rest: ParsedRouteFilter
  setRange: (range: GradeBounds) => void
  setRest: (rest: ParsedRouteFilter) => void
}

const Context = createContext<Draft | null>(null)

/** The filter as the open sheet has it. Closing the sheet drops it. */
export function DraftProvider({ children }: { children: ReactNode }) {
  const { filter } = useExplore()
  const [range, setRange] = useState<GradeBounds>({
    maxGrade: filter.filter.maxGrade,
    minGrade: filter.filter.minGrade,
  })
  const [rest, setRest] = useState(() => withPart(filter, { maxGrade: undefined, minGrade: undefined }))
  return <Context value={{ range, rest, setRange, setRest }}>{children}</Context>
}

export function useDraft(): Draft {
  const draft = useContext(Context)
  if (draft == null) throw new Error('no filter draft here')
  return draft
}
