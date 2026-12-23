// First: the modules below need what it installs when they load.
import '../polyfills'
import { Stack } from 'expo-router'
import { lazy, useEffect, useState } from 'react'
import { guard, type StartView } from '../auth/guard'
import { SignedIn } from '../start/SignedIn'
import { TryAgain } from '../start/TryAgain'
import { app, events, store, VERSION } from '../sync/native'
import { Refusals } from '../temp/refusals/Refusals'
import { SignIn } from '../temp/signin/SignIn'
import { SignOutButton } from '../temp/signin/SignOutButton'
import { UpdateNotice } from '../temp/update/UpdateNotice'
import { AppTheme } from '../theme/AppTheme'

function Layout() {
  const [view, setView] = useState<StartView>()
  /** `undefined`: no refusal since the app started. Kept in memory, so it holds until the app is closed. */
  const [refusedBelow, setRefusedBelow] = useState<null | string>()
  const [line, setLine] = useState<string>()

  const check = () => void start().then(setView)

  useEffect(() => {
    events.outdated = (minVersion) => setRefusedBelow(minVersion ?? null)
    // Nothing shows while the account's database closes: sign-in waits for the cleared device.
    events.leaving = () => setView(undefined)
    events.signedOut = () => setView({ show: 'signIn' })
    check()
  }, [])

  const screen = () => {
    if (view == null) return null
    if (view.show === 'tryAgain') {
      return <TryAgain onRetry={check} />
    }
    if (view.show === 'signIn') {
      return (
        <SignIn
          line={line}
          onSignedIn={() => {
            setLine(undefined)
            check()
          }}
        />
      )
    }
    return (
      <SignedIn account={view.account} key={view.account} onNoProfile={setLine}>
        <Stack screenOptions={{ headerShown: false }} />
        <Refusals />
        <UpdateNotice build={VERSION} refusedBelow={refusedBelow} signOut={<SignOutButton />} />
      </SignedIn>
    )
  }
  return <AppTheme>{screen()}</AppTheme>
}

// `npm run storybook` shows the stories with no sign-in. A dynamic import, so that other builds drop the module.
export default process.env.EXPO_PUBLIC_STORYBOOK_ENABLED === 'true' ? lazy(() => import('../../.rnstorybook')) : Layout

/** Nothing stored: a database file left behind is removed before sign-in shows. */
async function start(): Promise<StartView> {
  const next = await guard(store)
  if (next.show === 'signIn') await app.wipe().catch(() => undefined)
  return next
}
