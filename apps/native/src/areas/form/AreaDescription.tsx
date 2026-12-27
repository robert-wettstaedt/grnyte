import { TextStep } from '../../forms/fields/page/TextStep'
import { m } from '../../paraglide/messages'
import { useAreaForm } from './AreaContext'

/** The page of the form that the description is typed on. */
export function AreaDescription() {
  const { onChange, values } = useAreaForm()
  return (
    <TextStep
      label={m.editor_descriptionLabel()}
      name="description"
      onDone={(description) => onChange({ description })}
      value={values.description}
    />
  )
}
