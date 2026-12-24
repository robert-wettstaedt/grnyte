import type { Refusal } from '../../../auth/api'
import { message } from '../../../auth/message'
import { m } from '../../../paraglide/messages'
import type { FieldProps } from './fieldProps'

/** What a field is checked by. `Value` is a string, a number, a boolean or nothing: it is compared with `===`. */
export type Checked<Value> = Pick<FieldProps<Value>, 'hint' | 'name' | 'optional' | 'value'> & {
  /** A rule the value can break, told once the field is left. */
  check?: (value: Value) => Refusal | undefined
  /** Nothing is filled in. */
  empty: boolean
  /** What the field was left with. A broken rule shows until it is changed. */
  left?: Value
}

type Shown<Value> = Checked<Value> & {
  asked: boolean
  refusal?: Refusal
  /** What the refusal was about. Once it is changed, the refusal no longer applies. */
  refusedValue?: Value
}

const optionalNote = () => m.common_optional().replace(/^./, (first) => first.toUpperCase())

/** What stands below a field: what is wrong with it, or else that it is optional and its hint. */
export function fieldNote<Value>(shown: Shown<Value>) {
  const { asked, check, empty, hint, left, name, optional, refusal, refusedValue, value } = shown
  if (asked && !optional && empty) return { failed: true, note: m.form_required() }
  if (refusal?.field === name && value === refusedValue) return { failed: true, note: message(refusal) }
  const broken = !empty && value === left ? check?.(value) : undefined
  if (broken != null) return { failed: true, note: message(broken) }
  const note = optional ? [optionalNote(), hint].filter(Boolean).join('. ') : hint
  return { failed: false, note }
}
