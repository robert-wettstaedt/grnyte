import { Button, View } from 'react-native'
import { m } from '../paraglide/messages'
import { ThemedText } from '../theme/ThemedText'
import { useTheme } from '../theme/useTheme'

/** The key store could not be read. */
export function TryAgain({ onRetry }: { onRetry: () => void }) {
  return (
    <View style={{ backgroundColor: useTheme().background, flex: 1, gap: 12, justifyContent: 'center', padding: 24 }}>
      <ThemedText testID="storeUnreadable">{m.auth_storeUnreadable()}</ThemedText>
      <Button onPress={onRetry} title={m.common_retry()} />
    </View>
  )
}
