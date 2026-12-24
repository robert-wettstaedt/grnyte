import { SignInScreen } from '../../auth/screens/SignInScreen'
import { useFlow } from '../../auth/signedOut/useFlow'

export default function CreateAccount() {
  const { flows, follow, held, locale, replaceBySignIn } = useFlow('create-account')
  return (
    <SignInScreen
      create
      email={held.email}
      key={locale}
      onSubmit={(email, password) => follow(() => flows.signUp(email, password))}
      onSwitch={replaceBySignIn}
    />
  )
}
