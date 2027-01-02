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
        // No spinner: a narrower button would pull up the page below while the system asks.
        disabled={busy}
        inline
        // Short beside the second button, so that both fit in one row on a small phone.
        label={m.push_turnOn()}
        onPress={() => {
          setBusy(true)
          void onEnable().finally(() => setBusy(false))
        }}
        said={m.push_enable()}
        testID="push-enable"
      />
      {dismissible ? (
        <ActionButton inline label={m.push_dismiss()} onPress={onDismiss} outlined testID="push-dismiss" />
      ) : null}
    </View>
  )
}
