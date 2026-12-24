import type { ObservableState } from '@expo/ui'
import { useImperativeHandle, useRef, useState } from 'react'
import { useCheck } from '../check/useCheck'
import type { TextFieldProps } from './field'

/** A text field's note, focus and typing. */
export function useField<Field extends { focus: () => Promise<void> }>(
  props: TextFieldProps,
  text: Pick<ObservableState<string>, 'get' | 'set'>,
) {
  const ref = useRef<Field>(null)
  // State may not hold the last keys yet when the field is left or submitted.
  const typed = useRef(props.value)
  const [left, setLeft] = useState<string>()
  const tidied = props.tidy?.(props.value) ?? props.value
  const check = useCheck({ ...props, empty: tidied.trim() === '', left }, ref)
  const focus = () => void ref.current?.focus()
  useImperativeHandle(props.ref, () => ({ focus }))
  const onChangeText = (now: string) => {
    if (now === typed.current) return
    typed.current = now
    props.onChangeText(now)
  }
  const onFocusChange = (now: boolean) => {
    if (!check.onFocusChange(now)) return
    if (props.tidy) {
      // `text` takes it over later, on the UI thread.
      const tidy = props.tidy(text.get())
      text.set(tidy)
      onChangeText(tidy)
    }
    setLeft(typed.current)
  }
  const submit = () => (props.next == null ? props.onSubmit?.() : props.next.current?.focus())
  return { ...check, focus, onChangeText, onFocusChange, ref, submit }
}
