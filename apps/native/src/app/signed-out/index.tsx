import { useIsFocused, useRouter } from 'expo-router'
import { useState } from 'react'
import { start } from '../../auth/screens/welcome/timeline'
import { useClock } from '../../auth/screens/welcome/useClock'
import { WelcomeScreen } from '../../auth/screens/welcome/WelcomeScreen'
import { useRoot } from '../../auth/signedOut/RootContext'
import { endSplash } from '../../start/splash/splash'

export default function Welcome() {
  const { endedByItself, locale, opensApp } = useRoot()
  const router = useRouter()
  // Decided once, when the route mounts: a notice that comes later starts no entrance, and none plays twice.
  const [from] = useState(() => start(opensApp, endedByItself ?? false))
  // The clock lives here, above the page that the language keys, so a change of the language keeps the time.
  const { begin, time } = useClock(from, useIsFocused())
  return (
    <WelcomeScreen
      clock={time}
      endedByItself={endedByItself}
      key={locale}
      onCreateAccount={() => router.navigate('/signed-out/create-account')}
      // The logo stands as the splash shows it until that is gone.
      onLayoutKnown={() => void endSplash().then(begin)}
      onSignIn={() => router.navigate('/signed-out/sign-in')}
    />
  )
}
