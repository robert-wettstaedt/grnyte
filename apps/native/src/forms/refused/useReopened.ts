import { useState } from 'react'
import type { useQueuedSave } from '../actions/useQueuedSave'
import type { Reason } from './reason'

type Save = Pick<ReturnType<typeof useQueuedSave>, 'refusal' | 'submit'>

/** What a form shows as refused: the `reason` it opened with, at its field until it saves, and then what the save answers. */
export function useReopened({ refusal, submit }: Save, reason: Reason | undefined): Save & { subtitle?: string } {
  const [sent, setSent] = useState(false)
  return {
    refusal: sent ? refusal : reason?.at,
    submit: () => {
      setSent(true)
      return submit()
    },
    subtitle: reason?.line,
  }
}
