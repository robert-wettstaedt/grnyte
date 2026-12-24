import { ForgotPasswordScreen } from '../../auth/screens/ForgotPasswordScreen'
import { useFlow } from '../../auth/signedOut/useFlow'

export default function Forgot() {
  const { flows, follow, held, locale, toSignIn } = useFlow('forgot')
  return (
    <ForgotPasswordScreen
      contested={held.contested}
      email={held.email}
      key={locale}
      onSignIn={toSignIn}
      onSubmit={(email) => follow(() => flows.forgot(email))}
    />
  )
}
