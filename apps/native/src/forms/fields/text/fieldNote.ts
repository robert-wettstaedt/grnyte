import type { Refusal } from '../../../auth/api'
import { message } from '../../../auth/message'
import { m } from '../../../paraglide/messages'
import type { TextFieldProps } from './field'

type Shown = Pick<TextFieldProps, 'check' | 'hint' | 'name' | 'optional' | 'value'> & {
  asked: boolean
  /** The text the field was left with. A broken rule shows until it is changed. */
  left?: string
  refusal?: Refusal
  /** The text the refusal was about. Once it is changed, the refusal no longer applies. */
  refusedValue?: string
}

const optionalNote = () => m.common_optional().replace(/^./, (first) => first.toUpperCase())

/** What stands below a field: what is wrong with it, or else that it is optional and its hint. */
export function fieldNote({ asked, check, hint, left, name, optional, refusal, refusedValue, value }: Shown) {
  if (asked && !optional && value.trim() === '') return { failed: true, note: m.form_required() }
  if (refusal?.field === name && value === refusedValue) return { failed: true, note: message(refusal) }
  const broken = value !== '' && value === left ? check?.(value) : undefined
  if (broken != null) return { failed: true, note: message(broken) }
  const note = optional ? [optionalNote(), hint].filter(Boolean).join('. ') : hint
  return { failed: false, note }
}
