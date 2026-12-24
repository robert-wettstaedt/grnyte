import { Stack, useRouter } from 'expo-router'
import { useMemo, useState } from 'react'
import { Platform } from 'react-native'
import { FlowContext } from '../../auth/signedOut/FlowContext'
import type { Held } from '../../auth/signedOut/next'
import { useRoot } from '../../auth/signedOut/RootContext'
import { RoundButton } from '../../button/RoundButton'
import { m } from '../../paraglide/messages'
import { useTheme } from '../../theme/useTheme'
import { ConfirmHost } from '../../ui/confirm/ConfirmHost'

/** Never keyed by the language, or a change of it would lose the code step and the way back. */
export default function SignedOut() {
  // Passed to each title: the compiler would keep a title that reads the language by itself.
  const { locale } = useRoot()
  const colors = useTheme()
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [held, setHeld] = useState<Held>({})
  const flow = useMemo(() => ({ busy, held, setBusy, setHeld }), [busy, held])
  return (
    <FlowContext value={flow}>
      {/* The page's title stands above its fields. This one is for the back button's menu and screen readers. */}
      <Stack
        screenOptions={{
          // The page would slide away and come back.
          gestureEnabled: !busy,
          headerBackButtonDisplayMode: 'minimal',
          headerShadowVisible: false,
          // Android's bar has a tone of its own, which would stand out above a page without a title in it.
          headerStyle: Platform.select({ android: { backgroundColor: colors.background } }),
          headerTitle: '',
          // Android's own arrow has no ground, unlike the app's other bar buttons.
          ...Platform.select({
            android: {
              headerBackVisible: false,
              headerLeft: () => (
                <RoundButton
                  flat
                  icon="arrow-left"
                  label={m.common_back({}, { locale })}
                  onPress={router.back}
                  testID="back"
                />
              ),
            },
          }),
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="sign-in" options={{ title: m.auth_signIn({}, { locale }) }} />
        <Stack.Screen name="create-account" options={{ title: m.auth_createAccount({}, { locale }) }} />
        <Stack.Screen name="forgot" options={{ title: m.auth_forgotTitle({}, { locale }) }} />
        <Stack.Protected guard={held.code != null}>
          <Stack.Screen name="code" options={{ title: m.auth_codeTitle({}, { locale }) }} />
        </Stack.Protected>
        <Stack.Protected guard={held.choose != null}>
          <Stack.Screen name="new-password" options={{ title: m.auth_newPasswordTitle({}, { locale }) }} />
        </Stack.Protected>
      </Stack>
      <ConfirmHost />
    </FlowContext>
  )
}
