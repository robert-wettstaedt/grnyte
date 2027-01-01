import { TextStep } from '../../forms/fields/page/TextStep'
import { m } from '../../paraglide/messages'
import { useAscentForm } from './AscentContext'

/** The page of the form that the notes are typed on. */
export function AscentNotes() {
  const { onChange, values } = useAscentForm()
  if (values == null) return null
  return (
    <TextStep
      label={m.ascents_form_notesLabel()}
      name="notes"
      onDone={(notes) => onChange({ notes })}
      value={values.notes}
    />
  )
}
