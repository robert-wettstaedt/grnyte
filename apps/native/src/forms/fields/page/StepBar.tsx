import { Platform } from 'react-native'
import { m } from '../../../paraglide/messages'
import { FormBar } from '../../actions/FormBar'
import { useLeaveGuard } from '../../useLeaveGuard'

interface Props {
  /** Whether leaving without Done would lose something. */
  changed: boolean
  /** Hands the page's value to the form. */
  onDone: () => void
  title: string
}

/** The bar of a later page of a form. The form gets the page's value on Done; any other way back drops it. */
export function StepBar({ changed, onDone, title }: Props) {
  const { cancel, finish } = useLeaveGuard(changed)
  return (
    <FormBar
      action={{
        label: m.common_done(),
        onPress: () => {
          onDone()
          finish()
        },
        saves: true,
      }}
      // As in the system's own forms: there iOS closes such a page with an X, Android with the back arrow.
      onCancel={Platform.OS === 'ios' ? cancel : undefined}
      title={title}
    />
  )
}
