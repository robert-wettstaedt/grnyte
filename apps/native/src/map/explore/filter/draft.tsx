import type { ParsedRouteFilter, RouteFilter } from '@grnyte/shared/map/explore/filter'
import { createContext, useContext, useRef, useState, type ReactNode } from 'react'
import { useExplore } from '../state'
import { withPart } from './edit'

/** Takes a state's setter: a second tap can come before the first is rendered, and must build on it. */
export type ChangeDraft = (change: (draft: ParsedRouteFilter) => ParsedRouteFilter) => void
export type GradeBounds = Pick<RouteFilter, 'maxGrade' | 'minGrade'>

interface Draft {
  /** The whole draft as last set: `range` and `rest` only follow with a render, and a quick tap on Apply comes before. */
  latest: () => ParsedRouteFilter
  range: GradeBounds
  /** The draft without its grade range, the same object while only the range moves: its routes are not read again. */
  rest: ParsedRouteFilter
  setRange: (range: GradeBounds) => void
  setRest: ChangeDraft
}

const Context = createContext<Draft | null>(null)

/** The filter as the open sheet has it. Closing the sheet drops it. */
export function DraftProvider({ children }: { children: ReactNode }) {
  const { filter } = useExplore()
  const [range, showRange] = useState<GradeBounds>({
    maxGrade: filter.filter.maxGrade,
    minGrade: filter.filter.minGrade,
  })
  const [rest, showRest] = useState(() => withPart(filter, { maxGrade: undefined, minGrade: undefined }))
  const last = useRef({ range, rest })
  const latest = () => withPart(last.current.rest, last.current.range)
  const setRange = (next: GradeBounds) => {
    last.current = { ...last.current, range: next }
    showRange(next)
  }
  const setRest: ChangeDraft = (change) => {
    const next = change(last.current.rest)
    last.current = { ...last.current, rest: next }
    showRest(next)
  }
  return <Context value={{ latest, range, rest, setRange, setRest }}>{children}</Context>
}

export function useDraft(): Draft {
  const draft = useContext(Context)
  if (draft == null) throw new Error('no filter draft here')
  return draft
}
