import { TextStep } from '../../../forms/fields/page/TextStep'
import { m } from '../../../paraglide/messages'
import { useNewArea } from './NewAreaContext'

/** The page of the form that the description is typed on. */
export function NewAreaDescription() {
  const { onChange, values } = useNewArea()
  return (
    <TextStep
      label={m.editor_descriptionLabel()}
      name="description"
      onDone={(description) => onChange({ description })}
      value={values.description}
    />
  )
}
