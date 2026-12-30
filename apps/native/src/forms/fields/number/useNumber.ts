import type { ObservableState } from '@expo/ui'
import { useLayoutEffect, useRef } from 'react'
import { m } from '../../../paraglide/messages'
import { getLocale } from '../../../paraglide/runtime'
import type { StepNumberProps } from './number'
import { leftWith, middleOf, numberOf, numberText, withUnit } from './numberText'

export const startText = ({ value }: StepNumberProps) => numberText(value, getLocale())

/** What both platforms' number pickers do: the form always holds a number it may save, and `text` what is typed. */
export function useNumber(props: StepNumberProps, text: Pick<ObservableState<string>, 'get' | 'set'>) {
  const { label, max, min, name, step, value } = props
  const focused = useRef(false)
  const told = useRef({ before: value, number: value })
  useLayoutEffect(() => {
    if (value === told.current.number) told.current.before = value
  }, [value])
  const onChange = (number: number | undefined) => {
    told.current = { before: value, number }
    props.onChange(number)
  }
  const show = (number: number | undefined) => text.set(numberText(number, getLocale()))
  return {
    onFocusChange: (now: boolean) => {
      // Compose also reports no focus when the field first appears.
      const left = focused.current && !now
      focused.current = now
      if (!left) return
      const number = leftWith(text.get(), value, props, getLocale())
      show(number)
      // The form took another number over while the sheet closed: it stays. One just told may not be rendered yet.
      if (value !== told.current.number && value !== told.current.before) return
      // iOS can leave out the change of a key that is typed right before its field is left.
      if (number !== value) onChange(number)
    },
    onTextChange: (typed: string) => onChange(numberOf(typed, props)),
    steps: {
      down: m.ascents_form_conditionDown({ label }),
      max,
      min,
      name,
      onChange: (number: number) => {
        show(number)
        onChange(number)
      },
      spoken: withUnit(props),
      step,
      up: m.ascents_form_conditionUp({ label }),
      value: value ?? middleOf({ max, min, step }),
    },
  }
}
