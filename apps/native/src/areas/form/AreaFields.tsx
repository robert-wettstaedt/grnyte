import { FieldGroup } from '../../forms/fields/group/FieldGroup'
import { PageField } from '../../forms/fields/page/PageField'
import { TextField } from '../../forms/fields/text/TextField'
import { m } from '../../paraglide/messages'
import { checkName, type AreaValues } from './device/saveArea'

interface Props {
  onChange: (change: Partial<AreaValues>) => void
  onOpenDescription: () => void
  values: AreaValues
}

export function AreaFields({ onChange, onOpenDescription, values }: Props) {
  return (
    <FieldGroup>
      <TextField
        check={checkName}
        hint={m.areas_nameHint()}
        kind="name"
        label={m.areas_namePlaceholder()}
        name="name"
        onChangeText={(name) => onChange({ name })}
        value={values.name}
      />
      <PageField
        hint={m.editor_descriptionHint()}
        label={m.editor_descriptionLabel()}
        name="description"
        onOpen={onOpenDescription}
        optional
        value={values.description}
      />
    </FieldGroup>
  )
}
