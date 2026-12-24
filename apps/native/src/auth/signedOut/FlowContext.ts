import { createContext, type Dispatch, type SetStateAction } from 'react'
import type { Held } from './next'

/** The flow's state, which `src/app/signed-out/_layout.tsx` keeps while its pages come and go. */
export const FlowContext = createContext<{
  /** A step is running: leaving its page would let a late answer act over another one. */
  busy: boolean
  held: Held
  setBusy: Dispatch<SetStateAction<boolean>>
  setHeld: Dispatch<SetStateAction<Held>>
}>({ busy: false, held: {}, setBusy: () => undefined, setHeld: () => undefined })
