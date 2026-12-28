import { useNow } from '../../i18n/ago'
import { m } from '../../paraglide/messages'
import { ChoiceField } from '../fields/choice/ChoiceField'
import type { Side } from './choices'
import { ConflictAuthor } from './ConflictAuthor'
import { conflictWords, type Other } from './conflictWords'

export interface ConflictFieldProps extends Other {
  /** The label of the field that both changed. */
  label: string
  /** The field's name in the app API. */
  name: string
  onPick: (side: Side) => void
  /** Whether their version is on the device. */
  ready: boolean
  side: Side
}

/** Right below a field that someone else changed meanwhile, in a `FieldGroup` of their own: who, when, and which version to keep. */
export function ConflictField({ label, name, onPick, ready, side, ...other }: ConflictFieldProps) {
  const { said, theirs } = conflictWords(other, useNow())
  return (
    <ChoiceField
      above={<ConflictAuthor author={other.author === '' ? null : other.author} said={said} />}
      // Without their version only the own one is left. SwiftUI cannot switch off one segment.
      disabled={!ready}
      label={label}
      name={`${name}-conflict`}
      onChange={onPick}
      options={[
        { label: m.queued_mine(), value: 'mine' },
        { label: theirs, value: 'theirs' },
      ]}
      value={side}
    />
  )
}
