import en from '@grnyte/shared/messages/en'
import { Button, View } from 'react-native'
import { ThemedText } from '../theme/ThemedText'
import { useTheme } from '../theme/useTheme'

/** The key store could not be read. */
export function TryAgain({ onRetry }: { onRetry: () => void }) {
  return (
    <View style={{ backgroundColor: useTheme().background, flex: 1, gap: 12, justifyContent: 'center', padding: 24 }}>
      <ThemedText testID="storeUnreadable">{en.auth_storeUnreadable}</ThemedText>
      <Button onPress={onRetry} title={en.common_retry} />
    </View>
  )
}
