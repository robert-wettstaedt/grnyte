import { EditFields } from '../../../forms/edit/EditFields'
import { MenuField } from '../../../forms/fields/choice/MenuField'
import { FieldGroup } from '../../../forms/fields/group/FieldGroup'
import { m } from '../../../paraglide/messages'
import { checkName } from '../device/saveArea'
import type { NewArea } from './device/newArea'
import type { Region } from './device/regionChoice'

interface Props {
  onChange: (change: Partial<NewArea>) => void
  onOpenDescription: () => void
  /** The regions to choose from. Left out where the form names the place itself. */
  regions?: readonly Region[]
  /** None while the place it goes to is not read yet. */
  values: NewArea | undefined
}

/** The fields of a new area: its name, the way to its description, and its region where that is open. */
export function NewAreaFields({ onChange, onOpenDescription, regions, values }: Props) {
  return (
    <>
      <EditFields
        name={{
          autoFocus: values != null,
          check: checkName,
          hint: m.areas_nameHint(),
          label: m.areas_namePlaceholder(),
        }}
        onChange={onChange}
        onOpenDescription={onOpenDescription}
        values={values}
      />
      {regions && (
        <FieldGroup>
          <MenuField
            label={m.regions_title()}
            name="regionFk"
            onChange={(picked) => onChange({ regionFk: picked == null ? undefined : Number(picked) })}
            options={regions.map(({ name, nid }) => ({ label: name, value: String(nid) }))}
            value={values?.regionFk?.toString()}
          />
        </FieldGroup>
      )}
    </>
  )
}
