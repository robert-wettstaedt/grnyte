import { Platform } from 'react-native'
import { m } from '../../../paraglide/messages'
import { sayCleared } from '../../../ui/a11y/sayCleared'
import { useTitleBelow } from '../../actions/bar'
import { FormBar } from '../../actions/FormBar'
import { useLeaveGuard } from '../../useLeaveGuard'

interface Props {
  /** Whether leaving without Done would lose something. */
  changed: boolean
  /** The name of what "Clear" empties, where the title says more. */
  cleared?: string
  /** Empties the page. `null` while it is empty. */
  onClear: (() => void) | null
  /** Hands the page's value to the form. */
  onDone: () => void
  title: string
}

/** The bar of a later page of a form. The form gets the page's value on Done; any other way back drops it. The page shows
 *  the title where `useTitleBelow` gives it one. */
export function StepBar({ changed, cleared, onClear, onDone, title }: Props) {
  const { cancel, finish } = useLeaveGuard(changed)
  const below = useTitleBelow(title, true)
  const clear = () => {
    onClear?.()
    sayCleared(cleared ?? title)
  }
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
      cleared={cleared}
      // As in the system's own forms: there iOS closes such a page with an X, Android with the back arrow.
      onCancel={Platform.OS === 'ios' ? cancel : undefined}
      onClear={onClear && clear}
      title={title}
      titleBelow={below != null}
    />
  )
}
