import { use, useEffect, useEffectEvent, useRef, useState, type RefObject } from 'react'
import { AccessibilityInfo } from 'react-native'
import { CheckContext } from './CheckContext'
import { fieldNote, type Checked } from './fieldNote'
import { keepFocusing, type Focusable } from './keepFocusing'

/**
 * A field's note, and the wiring that brings it into view and gives it the focus when it is the first to fail.
 * A field without a `ref` takes no focus, so a screen reader is told what is wrong with it.
 */
export function useCheck<Value>(field: Checked<Value> & { label: string }, ref?: RefObject<Focusable | null>) {
  const focused = useRef(false)
  const check = use(CheckContext)
  const { asked, refusal } = check
  const waiting = field.waiting === true
  // A refusal is about the value it meets, so one that comes before the value counts from the value's arrival.
  const met = waiting ? undefined : refusal
  const [last, setLast] = useState({ refusal: met, value: field.value })
  // Also in the render that brings a refusal: `useRowKey` decides in it.
  const refused = last.refusal === met ? last : { refusal: met, value: field.value }
  if (refused !== last) setLast(refused)
  const { failed, note } = fieldNote({
    ...field,
    asked: asked > 0,
    refusal,
    refusedValue: refused.value,
  })
  const fails = useEffectEvent(() => failed)
  const taken = useEffectEvent(() => focused.current || check.taker?.() != null)
  const tell = useEffectEvent(() => {
    // Whoever had the field, even for a moment, has seen its error.
    if (failed && !focused.current && check.taker?.() !== field.name)
      AccessibilityInfo.announceForAccessibility(`${field.label}, ${note}`)
  })
  // iOS does not report that a row scrolled away lost the focus to the closed keyboard, and it would not be asked again.
  useEffect(() => {
    if (check.shut?.()) focused.current = false
  }, [check])
  const { name } = field
  useEffect(() => {
    if (!fails() || !check.claim(check)) return
    check.show?.(name)
    // A touch stops a scroll that is under way.
    const again = setTimeout(() => taken() || check.show?.(name), 500)
    const telling = ref ? undefined : setTimeout(tell, 1000)
    const stopFocusing = ref && keepFocusing(ref, taken, tell)
    return () => {
      clearTimeout(again)
      clearTimeout(telling)
      stopFocusing?.()
    }
  }, [check, name, ref, waiting])
  /** True when the field is left. Compose also reports no focus when a field first appears. */
  const onFocusChange = (now: boolean) => {
    const left = focused.current && !now
    focused.current = now
    if (now) check.take?.(name)
    return left
  }
  return { failed, note, onFocusChange }
}
