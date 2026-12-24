import { Stack } from 'expo-router'
import { RootContext, type SignedOutRoot } from '../auth/signedOut/RootContext'
import { SIGNED_IN_ROUTES } from './routes'

/** The root's stack while nobody is signed in. A link to any page of the app leads to the welcome page. */
export function SignedOutStack(root: SignedOutRoot) {
  return (
    <RootContext value={root}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="signed-out" />
        <Stack.Protected guard={false} redirectTo="signed-out">
          {SIGNED_IN_ROUTES.map((name) => (
            <Stack.Screen key={name} name={name} />
          ))}
        </Stack.Protected>
      </Stack>
    </RootContext>
  )
}
