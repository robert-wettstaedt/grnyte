import type { Refusal } from '../../../auth/api'
import { message } from '../../../auth/message'
import { m } from '../../../paraglide/messages'
import type { FieldProps, Held } from './fieldProps'

/** What a field is checked by. `Value` is a string, a number, a boolean or nothing: it is compared with `===`. */
export type Checked<Value> = Pick<FieldProps<Value>, 'hint' | 'name' | 'optional'> & {
  /** A rule the value can break, told once the field is left. */
  check?: (value: Value) => Refusal | undefined
  /** Nothing is filled in. Without it, that there is no value. */
  empty?: boolean
  /** What the field was left with. A broken rule shows until it is changed. */
  left?: Value
} & Held<Value>

type Shown<Value> = Checked<Value> & {
  asked: boolean
  refusal?: Refusal
  /** What the refusal was about. Once it is changed, the refusal no longer applies. */
  refusedValue?: Value
}

const optionalNote = () => m.common_optional().replace(/^./, (first) => first.toUpperCase())

/** What stands below a field: what is wrong with it, or else that it is optional and its hint. */
export function fieldNote<Value>(shown: Shown<Value>) {
  const { asked, check, hint, left, name, optional, refusal, refusedValue } = shown
  const note = optional ? [optionalNote(), hint].filter(Boolean).join('. ') : hint
  if (shown.waiting) return { failed: false, note }
  const { empty = shown.value == null, value } = shown
  if (asked && !optional && empty) return { failed: true, note: m.form_required() }
  if (refusal?.field === name && value === refusedValue) return { failed: true, note: message(refusal) }
  const broken = !empty && value === left ? check?.(value) : undefined
  if (broken != null) return { failed: true, note: message(broken) }
  return { failed: false, note }
}
