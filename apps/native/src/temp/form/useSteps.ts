import { createContext, use } from 'react'
import type { useLeaveGuard } from '../../forms/useLeaveGuard'

type Steps = ReturnType<typeof useLeaveGuard> & {
  name: string
  path: string
  setName: (name: string) => void
  setPath: (path: string) => void
}
export const StepsContext = createContext<null | Steps>(null)

export function useSteps() {
  const steps = use(StepsContext)
  if (steps == null) throw new Error('a step is shown outside its form')
  return steps
}
