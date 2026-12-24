import { SignInScreen } from '../../auth/screens/SignInScreen'
import { useFlow } from '../../auth/signedOut/useFlow'

export default function SignIn() {
  const { flows, follow, held, locale, toCreateAccount, toForgot } = useFlow('sign-in')
  return (
    <SignInScreen
      email={held.email}
      key={locale}
      onForgot={toForgot}
      onSubmit={(email, password) => follow(() => flows.signIn(email, password))}
      onSwitch={toCreateAccount}
    />
  )
}
