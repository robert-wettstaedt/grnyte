import en from '@grnyte/shared/messages/en'
import type { Refusal } from '../../auth/api'
import { message } from '../../auth/message'

/** One line of text in a form. */
export type TextFieldProps = {
  hint?: string
  label: string
  /** The field's name in the app API, which a refusal's `field` carries. */
  name: string
  onChangeText: (text: string) => void
  /** Marks the field as optional. A field without it is required, in every form of both apps. */
  optional?: boolean
  placeholder?: string
  /** The text it holds. Only the first one is written to it: text written back by a slow JS thread drops keys. */
  value: string
}

type Shown = Pick<TextFieldProps, 'hint' | 'name' | 'optional' | 'value'> & {
  asked: boolean
  refusal?: Refusal
  /** The text the refusal was about. Once it is changed, the refusal no longer applies. */
  refusedValue?: string
}

const OPTIONAL = `${en.common_optional[0].toUpperCase()}${en.common_optional.slice(1)}`

/** What stands below a field: what is wrong with it, or else that it is optional and its hint. */
export function fieldNote({ asked, hint, name, optional, refusal, refusedValue, value }: Shown) {
  if (asked && !optional && value.trim() === '') return { failed: true, note: en.form_required }
  if (refusal?.field === name && value === refusedValue) return { failed: true, note: message(refusal) }
  const note = optional ? [OPTIONAL, hint].filter(Boolean).join('. ') : hint
  return { failed: false, note }
}
