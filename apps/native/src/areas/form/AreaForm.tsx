import { useLocalSearchParams } from 'expo-router'
import { useOpenStep } from '../../forms/fields/page/useOpenStep'
import { FormScreen } from '../../forms/FormScreen'
import { m } from '../../paraglide/messages'
import { useAreaForm } from './AreaContext'
import { AreaFields } from './AreaFields'

/** The first page of the form: the name, the way to the description, and the action. */
export function AreaForm() {
  // As the page was opened: with the area's other id the description would open in a second form.
  const { id } = useLocalSearchParams<{ id: string }>()
  const { busy, cancel, conflicts, onChange, refusal, submit, subtitle, values } = useAreaForm()
  const { open, opening } = useOpenStep()
  return (
    <FormScreen
      action={{
        busy,
        incomplete: values.name.trim() === '',
        label: m.common_save(),
        onPress: () => {
          if (!opening()) submit()
        },
        saves: true,
      }}
      onCancel={cancel}
      refusal={refusal}
      subtitle={subtitle}
      title={m.areas_editArea()}
    >
      <AreaFields
        conflicts={conflicts}
        onChange={onChange}
        onOpenDescription={() => open(`/areas/${id}/edit/description`)}
        values={values}
      />
    </FormScreen>
  )
}
