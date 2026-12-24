import { use, useEffect, useEffectEvent, useImperativeHandle, useRef, useState } from 'react'
import { showRefusal } from '../../showRefusal'
import { CheckContext } from '../CheckContext'
import type { TextFieldProps } from './field'
import { fieldNote } from './fieldNote'

/** A field's note, and the wiring that gives it the focus when it is the first to fail: it may be scrolled out of view. */
export function useField<Field extends { focus: () => Promise<void> }>(props: TextFieldProps) {
  const ref = useRef<Field>(null)
  const focused = useRef(false)
  // State may not hold the last keys yet when the field is left or submitted.
  const typed = useRef(props.value)
  const [left, setLeft] = useState<string>()
  const telling = useRef<ReturnType<typeof setTimeout>>(undefined)
  const [missed, setMissed] = useState(0)
  const check = use(CheckContext)
  const { asked, refusal } = check
  const [refused, setRefused] = useState({ refusal, value: props.value })
  if (refused.refusal !== refusal) setRefused({ refusal, value: props.value })
  const { failed, note } = fieldNote({ ...props, asked: asked > 0, left, refusal, refusedValue: refused.value })
  const fails = useEffectEvent(() => failed)
  // iOS drops a row that is scrolled far away, and `Form` has no way to scroll to it: then a dialog says what is wrong.
  const tell = useEffectEvent(() => {
    if (focused.current || !failed) return
    // SwiftUI keeps the focus it could not give, and ignores the next one: only a new native field forgets it.
    setMissed((count) => count + 1)
    showRefusal(`${props.label}: ${note}`)
  })
  useEffect(() => {
    if (!fails() || !check.claim(check)) return
    // Android's bar swaps its spinner for the action in the same moment, and the focus would be lost to that.
    const focusing = setTimeout(() => void ref.current?.focus(), 300)
    telling.current = setTimeout(tell, 1000)
    return () => {
      clearTimeout(focusing)
      clearTimeout(telling.current)
    }
  }, [check])
  const focus = () => void ref.current?.focus()
  useImperativeHandle(props.ref, () => ({ focus }))
  const onChangeText = (text: string) => {
    typed.current = text
    props.onChangeText(text)
  }
  const onFocusChange = (now: boolean) => {
    focused.current = now
    // Whoever leaves the field again within that second has seen its error.
    if (now) clearTimeout(telling.current)
    else setLeft(typed.current)
  }
  const submit = () => (props.next == null ? props.onSubmit?.() : props.next.current?.focus())
  return { failed, focus, missed, note, onChangeText, onFocusChange, ref, submit }
}
