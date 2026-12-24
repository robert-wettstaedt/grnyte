import { use, useEffect, useEffectEvent, useRef, useState, type RefObject } from 'react'
import { showRefusal } from '../../showRefusal'
import { CheckContext } from './CheckContext'
import { fieldNote, type Checked } from './fieldNote'

/**
 * A field's note, and the wiring that gives it the focus when it is the first to fail: it may be scrolled out of view.
 * A field without a `ref` takes no focus, and a dialog names it.
 */
export function useCheck<Value>(
  field: Omit<Checked<Value>, 'empty'> & { empty?: boolean; label: string },
  ref?: RefObject<null | { focus: () => Promise<void> }>,
) {
  const focused = useRef(false)
  const telling = useRef<ReturnType<typeof setTimeout>>(undefined)
  const [missed, setMissed] = useState(0)
  const check = use(CheckContext)
  const { asked, refusal } = check
  const [refused, setRefused] = useState({ refusal, value: field.value })
  if (refused.refusal !== refusal) setRefused({ refusal, value: field.value })
  const { failed, note } = fieldNote({
    empty: field.value == null,
    ...field,
    asked: asked > 0,
    refusal,
    refusedValue: refused.value,
  })
  const fails = useEffectEvent(() => failed)
  // iOS drops a row that is scrolled far away, and `Form` has no way to scroll to it: then a dialog says what is wrong.
  const tell = useEffectEvent(() => {
    if (focused.current || !failed) return
    // SwiftUI keeps the focus it could not give, and ignores the next one: only a new native field forgets it.
    setMissed((count) => count + 1)
    showRefusal(`${field.label}: ${note}`)
  })
  useEffect(() => {
    if (!fails() || !check.claim(check)) return
    // Android's bar swaps its spinner for the action in the same moment, and the focus would be lost to that.
    const focusing = setTimeout(() => void ref?.current?.focus(), 300)
    telling.current = setTimeout(tell, 1000)
    return () => {
      clearTimeout(focusing)
      clearTimeout(telling.current)
    }
  }, [check, ref])
  /** True when the field is left. Compose also reports no focus when a field first appears. */
  const onFocusChange = (now: boolean) => {
    const left = focused.current && !now
    focused.current = now
    // Whoever leaves the field again within that second has seen its error.
    if (now) clearTimeout(telling.current)
    return left
  }
  return { failed, missed, note, onFocusChange }
}
