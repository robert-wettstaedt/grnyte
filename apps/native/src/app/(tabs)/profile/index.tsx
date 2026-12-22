import { Stack } from 'expo-router'
import { View } from 'react-native'
import { useBarInset } from '../../../shell/barInset'
import { Debug } from '../../../temp/debug/Debug'
import { SignOutButton } from '../../../temp/signout/SignOutButton'

export default function Profile() {
  const barInset = useBarInset()
  return (
    <View style={{ flex: 1, paddingBottom: barInset }}>
      <Stack.Screen options={{ headerShown: false }} />
      <Debug signOut={<SignOutButton />} />
    </View>
  )
}
