import { StyleSheet, Text, View } from 'react-native'
import { ActionButton } from '../../auth/ui/ActionButton'
import { m } from '../../paraglide/messages'
import { useTheme } from '../../theme/useTheme'
import type { endOf } from './items'

interface Props {
  end: ReturnType<typeof endOf>
  onOlder: () => void
  onRetry: () => void
}

export function FeedEnd({ end, onOlder, onRetry }: Props) {
  const { muted } = useTheme()
  if (end == null) return null
  const { action, text } = {
    failed: {
      action: { label: m.common_retry(), onPress: onRetry, testID: 'feedRetry' },
      text: m.error_generic_title(),
    },
    older: { action: { label: m.feed_loadOlder(), onPress: onOlder, testID: 'loadOlder' }, text: undefined },
    recentOnly: { action: undefined, text: m.feed_mostRecentOnly() },
  }[end]
  return (
    <View style={styles.end}>
      {text && <Text style={[styles.text, { color: muted }]}>{text}</Text>}
      {action && <ActionButton {...action} inline outlined />}
    </View>
  )
}

const styles = StyleSheet.create({
  end: { alignItems: 'center', gap: 12, paddingHorizontal: 32, paddingVertical: 20 },
  text: { fontSize: 13, lineHeight: 18, textAlign: 'center' },
})
