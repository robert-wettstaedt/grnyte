import { useState } from 'react'
import { Platform } from 'react-native'
import { FormBar } from '../../forms/actions/FormBar'
import { TextPage } from '../../forms/fields/page/TextPage'
import { useLeaveGuard } from '../../forms/useLeaveGuard'
import { m } from '../../paraglide/messages'
import { useAscentForm } from './AscentContext'

/** The page of the form that the notes are typed on. The form gets them on Done; any other way back drops them. */
export function AscentNotes() {
  const { onChange, values } = useAscentForm()
  const [notes, setNotes] = useState(values.notes)
  const { cancel, finish } = useLeaveGuard(notes !== values.notes)
  return (
    <>
      <FormBar
        action={{
          label: m.common_done(),
          onPress: () => {
            onChange({ notes })
            finish()
          },
          saves: true,
        }}
        // As in the system's own forms: there iOS closes such a page with an X, Android with the back arrow.
        onCancel={Platform.OS === 'ios' ? cancel : undefined}
        shown
        title={m.ascents_form_notesLabel()}
      />
      <TextPage
        label={m.ascents_form_notesLabel()}
        name="notes"
        onChangeText={setNotes}
        placeholder={m.editor_placeholder()}
        value={notes}
      />
    </>
  )
}
