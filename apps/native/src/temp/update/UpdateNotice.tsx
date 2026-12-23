import { useQuery } from '@powersync/react'
import { useState, type ReactNode } from 'react'
import { Button, Modal, View } from 'react-native'
import { m } from '../../paraglide/messages'
import { ThemedText } from '../../theme/ThemedText'
import { useTheme } from '../../theme/useTheme'
import { notice } from '../../update/notice'

/** Temporary. `refusedBelow`: the minimum version of a refusal since the app started (`null`: it named none). */
export function UpdateNotice({
  build,
  refusedBelow,
  signOut,
}: {
  build: string
  refusedBelow?: null | string
  signOut: ReactNode
}) {
  // Watched: a change that arrives while the app is open shows at once.
  const { data } = useQuery<{ optional: null | string; required: null | string }>(
    'select optional, required from app_versions limit 1',
  )
  const [dismissed, setDismissed] = useState(false)
  const theme = useTheme()
  const show = notice({ build, refusedBelow, row: data[0] })

  if (show === 'required') {
    return (
      // No way to close it: hardware back does nothing.
      <Modal animationType="fade" onRequestClose={() => {}} visible>
        <View
          style={{ backgroundColor: theme.background, flex: 1, gap: 16, justifyContent: 'center', padding: 24 }}
          testID="updateRequired"
        >
          <ThemedText style={{ fontSize: 20, fontWeight: '600' }}>{m.appUpdate_requiredTitle()}</ThemedText>
          <ThemedText>{m.appUpdate_requiredBody()}</ThemedText>
          {signOut}
        </View>
      </Modal>
    )
  }
  return (
    <Modal
      animationType="slide"
      onRequestClose={() => setDismissed(true)}
      transparent
      visible={show === 'optional' && !dismissed}
    >
      <View style={{ flex: 1, justifyContent: 'flex-end' }}>
        <View style={{ backgroundColor: theme.surface, gap: 12, padding: 24 }} testID="updateOptional">
          <ThemedText style={{ fontSize: 20, fontWeight: '600' }}>{m.appUpdate_optionalTitle()}</ThemedText>
          <ThemedText>{m.appUpdate_optionalBody()}</ThemedText>
          <Button onPress={() => setDismissed(true)} testID="updateDismiss" title={m.appUpdate_optionalDismiss()} />
        </View>
      </View>
    </Modal>
  )
}
