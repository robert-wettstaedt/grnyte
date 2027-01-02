import { useRef, useState } from 'react'
import type { Refusal } from '../api'

/** One submit at a time, and what the last one was refused with. `run` answers nothing when the flow moved on. */
export function useSubmit<Args extends unknown[]>(run: (...args: Args) => Promise<Refusal | undefined>) {
  const [busy, setBusy] = useState(false)
  const [refusal, setRefusal] = useState<Refusal>()
  // `busy` is a render late for a second tap.
  const running = useRef(false)
  const submit = async (...args: Args) => {
    if (running.current) return
    running.current = true
    setBusy(true)
    setRefusal(undefined)
    const refused = await run(...args).catch((): Refusal => ({ code: 'auth_unexpectedError' }))
    running.current = false
    setBusy(false)
    setRefusal(refused)
  }
  return { busy, refusal, submit }
}
