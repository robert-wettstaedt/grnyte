import { createContext } from 'react'
import type { Refusal } from '../../../auth/api'

/** What the fields are checked against: a new one for each press with a required field empty, and for each refusal. */
export type Check = {
  /** How often the action was pressed with a required field empty. Once it was, every such field says so. */
  asked: number
  /** True for the first to call it with this check: only the first failing field takes the focus. */
  claim: (check: Check) => boolean
  refusal?: Refusal
  /** Brings the field with this name into view. */
  show?: (name: string) => void
  /** Whether the refused action closed the keyboard, and so took the focus from its field. */
  shut?: () => boolean
  /** Told by each field that gets the focus. */
  take?: (name: string) => void
  /** The first field that got the focus since the refusal: the refused one, or another that was tapped. */
  taker?: () => string | undefined
}

/** A `claim` of its own for each form. */
export function createClaim() {
  let claimed: Check | undefined
  return (check: Check) => {
    if (claimed === check) return false
    claimed = check
    return true
  }
}

export const CheckContext = createContext<Check>({ asked: 0, claim: () => false })
