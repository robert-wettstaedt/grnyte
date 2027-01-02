import type { ReactNode } from 'react'
import { m } from '../../paraglide/messages'
import type { FieldConflicts } from '../conflict/choices'
import { ConflictField } from '../conflict/ConflictField'
import { heldOf } from '../fields/check/fieldProps'
import { FieldGroup } from '../fields/group/FieldGroup'
import { PageField } from '../fields/page/PageField'
import type { TextFieldProps } from '../fields/text/field'
import { TextField } from '../fields/text/TextField'
import type { Edited } from './edited'
import type { Versions } from './state/taken'

/** What differs in the name's field from one kind of row to the next. */
export type NameField = Pick<TextFieldProps, 'autoFocus' | 'check' | 'hint' | 'label' | 'optional'>

interface Props {
  conflicts?: FieldConflicts<Edited>
  /** Draws the location, in a group of its own below the texts. */
  location?: (moves: boolean) => ReactNode
  name: NameField
  onChange: (change: Partial<Edited>) => void
  onOpenDescription: () => void
  /** None while they are not read yet. */
  values: Edited | undefined
  versions?: Versions<Edited>
}

// fallow-ignore-next-line complexity -- CRAP only: no component runner; its rules have tests, checked on devices
export function EditFields({
  conflicts = {},
  location,
  name,
  onChange,
  onOpenDescription,
  values,
  versions = {},
}: Props) {
  // What is taken over beside a conflict can be higher or lower than before.
  const moves = Object.keys(conflicts).length > 0
  // Each choice belongs to one field, so the fields come apart. The name stays where it is, with its focus.
  const apart = conflicts.name != null || conflicts.description != null
  const description = (
    <PageField
      conflicting={conflicts.description != null}
      hint={m.editor_descriptionHint()}
      key="description"
      label={m.editor_descriptionLabel()}
      name="description"
      onOpen={onOpenDescription}
      optional
      other={conflicts.description?.other}
      {...heldOf(values, ({ description }) => description)}
      version={versions.description}
    />
  )
  return (
    <>
      <FieldGroup moves={moves}>
        <TextField
          {...name}
          conflicting={conflicts.name != null}
          key="name"
          kind="name"
          name="name"
          onChangeText={(text) => onChange({ name: text })}
          {...heldOf(values, ({ name }) => name)}
          version={versions.name}
        />
        {conflicts.name && <ConflictField key="name-conflict" label={name.label} {...conflicts.name.choice} />}
        {!apart && description}
      </FieldGroup>
      {apart && (
        <FieldGroup moves={moves}>
          {description}
          {conflicts.description && (
            <ConflictField
              key="description-conflict"
              label={m.editor_descriptionLabel()}
              {...conflicts.description.choice}
            />
          )}
        </FieldGroup>
      )}
      {location?.(moves)}
    </>
  )
}
