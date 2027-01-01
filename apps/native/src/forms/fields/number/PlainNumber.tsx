import { useState } from 'react'
import { getLocale } from '../../../paraglide/runtime'
import { TextField } from '../text/TextField'
import type { PlainNumberProps } from './number'
import { leftWith, numberOf, numberText } from './numberText'

/** A text field on the number keyboard. The form always holds a number it may save, and leaving the field shows that one. */
export function PlainNumber(props: PlainNumberProps) {
  const { decimals, min, onChange, value, version, waiting, ...field } = props
  const [text, setText] = useState(() => numberText(value, getLocale()))
  const [shown, setShown] = useState({ version, waiting })
  if (shown.version !== version || shown.waiting !== waiting) {
    setShown({ version, waiting })
    setText(numberText(value, getLocale()))
  }
  return (
    <TextField
      {...field}
      kind={min < 0 ? 'signed' : decimals ? 'decimal' : 'number'}
      onChangeText={(typed) => {
        setText(typed)
        onChange(numberOf(typed, props))
      }}
      tidy={(typed) => numberText(leftWith(typed, value, props, getLocale()), getLocale())}
      version={version}
      {...(waiting ? { waiting } : { value: text })}
    />
  )
}
