import { m } from '../../paraglide/messages'
import { TextStep } from '../fields/page/TextStep'
import { useEdit } from './EditContext'

/** The page of the form that the description is typed on. */
export function EditDescription() {
  const { onChange, values } = useEdit()
  if (values == null) return null
  return (
    <TextStep
      label={m.editor_descriptionLabel()}
      name="description"
      onDone={(description) => onChange({ description })}
      value={values.description}
    />
  )
}
