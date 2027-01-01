import type { ObservableState } from '@expo/ui'
import { use, useEffect, useImperativeHandle, useRef, useState } from 'react'
import { sayCleared } from '../../../../ui/a11y/sayCleared'
import { EnteringContext } from '../../../edit/state/entering'
import type { Focusable } from '../../check/keepFocusing'
import { useCheck } from '../../check/useCheck'
import type { TextFieldProps } from '../field'
import { useVersion } from './useVersion'

/** A text field's note, focus and typing. */
export function useField<Field extends Focusable>(
  props: TextFieldProps,
  text: Pick<ObservableState<string>, 'get' | 'set' | 'value'>,
) {
  const ref = useRef<Field>(null)
  const { value = '' } = props
  // State may not hold the last keys yet when the field is left or submitted.
  const typed = useRef(value)
  const [left, setLeft] = useState<string>()
  const tidied = props.tidy?.(value) ?? value
  const check = useCheck({ ...props, empty: tidied.trim() === '', left }, ref)
  const form = use(EnteringContext)
  const { name } = props
  useEffect(() => () => form?.focus(name, false), [form, name])
  const focus = () => void ref.current?.focus()
  useImperativeHandle(props.ref, () => ({ focus }))
  const { empty, isLate, ...fade } = useVersion({
    onLanded: () => tell(text.get()),
    onWrite: () => {
      typed.current = value
      setLeft((was) => was && value)
    },
    text,
    value,
    // A field that waits has no text of a version to fade out.
    version: props.waiting ? undefined : props.version,
    waiting: props.waiting,
  })
  const tell = (now: string) => {
    if (now === typed.current) return
    typed.current = now
    props.onChangeText(now)
  }
  const onChangeText = (now: string) => {
    // A key from right before the write can arrive after it: the field no longer holds what it says.
    if (isLate() || now !== text.get()) return
    tell(now)
  }
  const onFocusChange = (now: boolean) => {
    form?.focus(name, now)
    if (!check.onFocusChange(now)) return
    if (props.tidy && !isLate()) {
      // `text` takes it over later, on the UI thread.
      const tidy = props.tidy(text.get())
      text.set(tidy)
      tell(tidy)
    }
    setLeft(typed.current)
  }
  const clear = () => {
    if (isLate()) return
    tell('')
    empty()
    sayCleared(props.label)
  }
  const submit = () => (props.next == null ? props.onSubmit?.() : props.next.current?.focus())
  return { ...check, ...fade, clear, focus, onChangeText, onFocusChange, ref, submit }
}
