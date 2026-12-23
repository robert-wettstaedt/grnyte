import en from '@grnyte/shared/messages/en'
import { Button, Text, useColorScheme, View } from 'react-native'

/** The key store could not be read. */
export function TryAgain({ onRetry }: { onRetry: () => void }) {
  // No theme yet: unstyled text is black on iOS and the bare window turns dark with the phone, so both are set.
  const [ink, paper] = useColorScheme() === 'dark' ? ['#fff', '#000'] : ['#000', '#fff']
  return (
    <View style={{ backgroundColor: paper, flex: 1, gap: 12, justifyContent: 'center', padding: 24 }}>
      <Text style={{ color: ink }} testID="storeUnreadable">
        {en.auth_storeUnreadable}
      </Text>
      <Button onPress={onRetry} title={en.common_retry} />
    </View>
  )
}
