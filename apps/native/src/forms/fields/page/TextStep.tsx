import { useState } from 'react'
import { Platform } from 'react-native'
import { m } from '../../../paraglide/messages'
import { FormBar } from '../../actions/FormBar'
import { useLeaveGuard } from '../../useLeaveGuard'
import { TextPage } from './TextPage'

/** The page of a form that one long text is typed on. The form gets it on Done; any other way back drops it. */
export function TextStep({
  label,
  name,
  onDone,
  value,
}: {
  label: string
  name: string
  onDone: (text: string) => void
  value: string
}) {
  const [text, setText] = useState(value)
  const { cancel, finish } = useLeaveGuard(text !== value)
  return (
    <>
      <FormBar
        action={{
          label: m.common_done(),
          onPress: () => {
            onDone(text)
            finish()
          },
          saves: true,
        }}
        // As in the system's own forms: there iOS closes such a page with an X, Android with the back arrow.
        onCancel={Platform.OS === 'ios' ? cancel : undefined}
        title={label}
      />
      <TextPage label={label} name={name} onChangeText={setText} placeholder={m.editor_placeholder()} value={text} />
    </>
  )
}
