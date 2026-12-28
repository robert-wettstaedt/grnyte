import type { FieldConflicts } from '../../forms/conflict/choices'
import { ConflictField } from '../../forms/conflict/ConflictField'
import { FieldGroup } from '../../forms/fields/group/FieldGroup'
import { PageField } from '../../forms/fields/page/PageField'
import { TextField } from '../../forms/fields/text/TextField'
import { m } from '../../paraglide/messages'
import { checkName, type AreaValues } from './device/saveArea'

interface Props {
  conflicts?: FieldConflicts<AreaValues>
  onChange: (change: Partial<AreaValues>) => void
  onOpenDescription: () => void
  values: AreaValues
}

// fallow-ignore-next-line complexity -- CRAP only: no component runner; its rules have tests, checked on devices
export function AreaFields({ conflicts = {}, onChange, onOpenDescription, values }: Props) {
  // Each choice belongs to one field, so the fields come apart. The name stays where it is, with its focus.
  const apart = conflicts.name != null || conflicts.description != null
  const description = (
    <PageField
      hint={m.editor_descriptionHint()}
      key="description"
      label={m.editor_descriptionLabel()}
      name="description"
      onOpen={onOpenDescription}
      optional
      other={conflicts.description?.other}
      value={values.description}
      version={conflicts.description?.version}
    />
  )
  return (
    <>
      <FieldGroup moves={apart}>
        <TextField
          check={checkName}
          hint={m.areas_nameHint()}
          key="name"
          kind="name"
          label={m.areas_namePlaceholder()}
          name="name"
          onChangeText={(name) => onChange({ name })}
          value={values.name}
          version={conflicts.name?.version}
        />
        {conflicts.name && (
          <ConflictField key="name-conflict" label={m.areas_namePlaceholder()} {...conflicts.name.choice} />
        )}
        {!apart && description}
      </FieldGroup>
      {apart && (
        <FieldGroup moves={apart}>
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
    </>
  )
}
