import { useRouter } from 'expo-router'
import { WelcomeScreen } from '../../auth/screens/WelcomeScreen'
import { useRoot } from '../../auth/signedOut/RootContext'

export default function Welcome() {
  const { endedByItself, locale } = useRoot()
  const router = useRouter()
  return (
    <WelcomeScreen
      endedByItself={endedByItself}
      key={locale}
      onCreateAccount={() => router.navigate('/signed-out/create-account')}
      onSignIn={() => router.navigate('/signed-out/sign-in')}
    />
  )
}
