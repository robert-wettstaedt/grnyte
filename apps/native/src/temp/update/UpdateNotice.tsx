import en from '@grnyte/shared/messages/en'
import { useQuery } from '@powersync/react'
import { useState, type ReactNode } from 'react'
import { Button, Modal, Text, View } from 'react-native'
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
  const show = notice({ build, refusedBelow, row: data[0] })

  if (show === 'required') {
    return (
      // No way to close it: hardware back does nothing.
      <Modal animationType="fade" onRequestClose={() => {}} visible>
        <View style={{ flex: 1, gap: 16, justifyContent: 'center', padding: 24 }} testID="updateRequired">
          <Text style={{ fontSize: 20, fontWeight: '600' }}>{en.appUpdate_requiredTitle}</Text>
          <Text>{en.appUpdate_requiredBody}</Text>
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
        <View style={{ backgroundColor: 'white', gap: 12, padding: 24 }} testID="updateOptional">
          <Text style={{ fontSize: 20, fontWeight: '600' }}>{en.appUpdate_optionalTitle}</Text>
          <Text>{en.appUpdate_optionalBody}</Text>
          <Button onPress={() => setDismissed(true)} testID="updateDismiss" title={en.appUpdate_optionalDismiss} />
        </View>
      </View>
    </Modal>
  )
}
