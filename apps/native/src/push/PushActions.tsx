import { useState } from 'react'
import { View } from 'react-native'
import { ActionButton } from '../auth/ui/ActionButton'
import { m } from '../paraglide/messages'

/** The ask card's buttons: the ask itself, or the way to the system's settings once it was refused. */
export function PushActions({
  dismissible,
  onDismiss,
  onEnable,
  onOpenSettings,
  state,
}: {
  dismissible: boolean
  onDismiss: () => void
  onEnable: () => Promise<unknown>
  onOpenSettings: () => void
  state: 'denied' | 'prompt' | 'unavailable'
}) {
  const [busy, setBusy] = useState(false)
  if (state === 'unavailable') return null
  if (state === 'denied') {
    return (
      <View style={{ flexDirection: 'row' }}>
        <ActionButton inline label={m.push_openSettings()} onPress={onOpenSettings} outlined testID="push-settings" />
      </View>
    )
  }
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      <ActionButton
        busy={busy}
        inline
        label={m.push_enable()}
        onPress={() => {
          setBusy(true)
          void onEnable().finally(() => setBusy(false))
        }}
        testID="push-enable"
      />
      {dismissible ? (
        <ActionButton inline label={m.push_dismiss()} onPress={onDismiss} outlined testID="push-dismiss" />
      ) : null}
    </View>
  )
}
