import type { ObservableState } from '@expo/ui'
import { useEffect, useRef } from 'react'
import { getLocale } from '../../../paraglide/runtime'
import type { Focusable } from '../check/keepFocusing'
import { useCheck } from '../check/useCheck'
import type { StepNumberProps } from './number'
import { leftWith, numberOf, numberText } from './numberText'

/** What both platforms' number fields do: the form always holds a number it may save, and `text` what is typed. */
export function useNumber<Field extends Focusable>(
  props: StepNumberProps,
  text: Pick<ObservableState<string>, 'get' | 'set'>,
) {
  const { onChange, value, version } = props
  const ref = useRef<Field>(null)
  const check = useCheck(props, ref)
  const show = (number: number | undefined) => text.set(numberText(number, getLocale()))
  const shown = useRef(version)
  useEffect(() => {
    if (shown.current === version) return
    shown.current = version
    text.set(numberText(value, getLocale()))
  }, [text, value, version])
  return {
    ...check,
    focus: () => void ref.current?.focus(),
    onFocusChange: (now: boolean) => {
      if (!check.onFocusChange(now)) return
      const number = leftWith(text.get(), value, props, getLocale())
      show(number)
      // iOS can leave out the change of a key that is typed right before its field is left.
      if (number !== value) onChange(number)
    },
    onTextChange: (typed: string) => onChange(numberOf(typed, props)),
    ref,
    /** Takes over the number that minus and plus made. */
    setNumber: (number: number) => {
      show(number)
      onChange(number)
    },
  }
}
