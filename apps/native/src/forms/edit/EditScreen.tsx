import { useLocalSearchParams } from 'expo-router'
import { m } from '../../paraglide/messages'
import { useOpenStep } from '../fields/page/useOpenStep'
import { FormScreen } from '../FormScreen'
import { FormNotice } from '../row/FormNotice'
import { FormWaiting } from '../row/FormWaiting'
import { useEdit } from './EditContext'
import { EditFields, type NameField } from './EditFields'

interface Props {
  missing: string
  name: NameField
  /** Where the form's pages are: `/<path>/<id>/edit`. */
  path: 'areas' | 'blocks'
  title: string
}

/** The first page of the form: the name, the way to the description, and the action. Or why there is no form. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; each state is seen on devices
export function EditScreen({ missing, name, path, title }: Props) {
  // As the page was opened: with the row's other id the description would open in a second form.
  const { id } = useLocalSearchParams<{ id: string }>()
  const { busy, cancel, conflicts, onChange, refusal, state, submit, subtitle, values } = useEdit()
  const { open, opening } = useOpenStep()
  const bar = { onCancel: cancel, title }
  if (state === 'waiting') return <FormWaiting {...bar} />
  if (state === 'missing')
    return <FormNotice {...bar} description={m.error_gone_body()} heading={missing} icon="map-pin-x" />
  if (state === 'denied')
    return (
      <FormNotice {...bar} description={m.form_noEditPermission()} heading={m.form_noPermissionTitle()} icon="lock" />
    )
  return (
    <FormScreen
      {...bar}
      action={{
        busy,
        incomplete: !name.optional && values.name.trim() === '',
        label: m.common_save(),
        onPress: () => {
          if (!opening()) submit()
        },
        saves: true,
      }}
      refusal={refusal}
      subtitle={subtitle}
    >
      <EditFields
        conflicts={conflicts}
        name={name}
        onChange={onChange}
        onOpenDescription={() => open(`/${path}/${id}/edit/description`)}
        values={values}
      />
    </FormScreen>
  )
}
