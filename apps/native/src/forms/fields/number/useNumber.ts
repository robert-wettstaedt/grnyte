import type { ObservableState } from '@expo/ui'
import { useRef } from 'react'
import { m } from '../../../paraglide/messages'
import { getLocale } from '../../../paraglide/runtime'
import type { StepNumberProps } from './number'
import { leftWith, middleOf, numberOf, numberText, withUnit } from './numberText'

export const startText = ({ value }: StepNumberProps) => numberText(value, getLocale())

/** What both platforms' number pickers do: the form always holds a number it may save, and `text` what is typed. */
export function useNumber(props: StepNumberProps, text: Pick<ObservableState<string>, 'get' | 'set'>) {
  const { label, max, min, name, onChange, step, value } = props
  const focused = useRef(false)
  const show = (number: number | undefined) => text.set(numberText(number, getLocale()))
  return {
    onFocusChange: (now: boolean) => {
      // Compose also reports no focus when the field first appears.
      const left = focused.current && !now
      focused.current = now
      if (!left) return
      const number = leftWith(text.get(), value, props, getLocale())
      show(number)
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
