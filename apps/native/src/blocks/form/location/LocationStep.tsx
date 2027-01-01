import { useState } from 'react'
import { Platform } from 'react-native'
import { useEdit } from '../../../forms/edit/EditContext'
import { useEntering } from '../../../forms/edit/state/entering'
import { useLeaveGuard } from '../../../forms/useLeaveGuard'
import { LocationMap } from './LocationMap'

/** The form's page with the map. The form gets the spot on Done; any other way back drops it. */
export function LocationStep() {
  const { onChange, values } = useEdit()
  const [moved, setMoved] = useState(false)
  useEntering('pin', true)
  const { cancel, finish } = useLeaveGuard(moved)
  if (values == null) return null
  return (
    <LocationMap
      at={values.pin ?? null}
      moved={moved}
      // As on the description's page: an X on iOS, the back arrow on Android.
      onCancel={Platform.OS === 'ios' ? cancel : undefined}
      onDone={(pin) => {
        if (pin != null) onChange({ pin })
        finish()
      }}
      onMoved={() => setMoved(true)}
      path="edit"
    />
  )
}
