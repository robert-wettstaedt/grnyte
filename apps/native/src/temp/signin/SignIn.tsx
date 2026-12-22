import en from '@grnyte/shared/messages/en'
import { useState } from 'react'
import { Button, Text, TextInput, View } from 'react-native'
import { signIn, type SignInResult } from '../../auth/signIn'
import { auth } from '../../sync/native'

const ERRORS: Record<Exclude<SignInResult, 'signedIn'>, string> = {
  failed: en.auth_unexpectedError,
  finishInWebApp: en.auth_finishInWebApp,
  wrongCredentials: en.auth_invalidCredentials,
}

/** Temporary: #1274 brings the real sign-in. `line` is a message from the layout (a session ended for a reason). */
export function SignIn({ line, onSignedIn }: { line?: string; onSignedIn: () => void }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(line)
  const [busy, setBusy] = useState(false)

  const submit = async () => {
    setBusy(true)
    const result = await signIn(auth, email.trim(), password)
    setBusy(false)
    if (result === 'signedIn') return onSignedIn()
    setError(ERRORS[result])
  }

  return (
    <View style={{ flex: 1, gap: 12, justifyContent: 'center', padding: 24 }}>
      <TextInput
        accessibilityLabel={en.auth_email}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        onChangeText={setEmail}
        placeholder={en.auth_email}
        style={{ borderWidth: 1, padding: 12 }}
        testID="email"
        value={email}
      />
      <TextInput
        accessibilityLabel={en.auth_password}
        autoComplete="current-password"
        onChangeText={setPassword}
        placeholder={en.auth_password}
        secureTextEntry
        style={{ borderWidth: 1, padding: 12 }}
        testID="password"
        value={password}
      />
      {error != null && <Text testID="error">{error}</Text>}
      <Button disabled={busy} onPress={() => void submit()} testID="signIn" title={en.auth_signIn} />
    </View>
  )
}
