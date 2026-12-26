// First: the modules below need what it installs when they load.
import '../polyfills'
import { useLocales } from 'expo-localization'
import { lazy, useEffect, useState } from 'react'
import { View } from 'react-native'
import { guard, type StartView } from '../auth/guard'
import { followSystem } from '../i18n/locale'
import { LocationProvider } from '../map/location/read/LocationProvider'
import { PlacesProvider } from '../map/place/places'
import { Screens } from '../start/Screens'
import { SignedIn } from '../start/SignedIn'
import { SignedOutStack } from '../start/SignedOutStack'
import { holdSplash } from '../start/splash/splash'
import { TryAgain } from '../start/TryAgain'
import { app, events, flows, push, store, VERSION } from '../sync/native'
import { SignOutButton } from '../temp/signout/SignOutButton'
import { UpdateNotice } from '../temp/update/UpdateNotice'
import { AppTheme } from '../theme/AppTheme'
import { swallowsOutsideTap } from '../ui/bubble/outsideTap'
import { ConfirmHost } from '../ui/confirm/ConfirmHost'
import { UploadProgress } from '../ui/pill/upload/UploadProgress'
import { RefusalNotices } from '../ui/refusals/refusals'
import { ToastHost } from '../ui/toast/ToastHost'

/** A page opened by a link from a closed app has the tabs under it. */
export const unstable_settings = { anchor: '(tabs)' }

function Layout() {
  // Read again when the app returns: what shows text below is keyed by it, never what holds the account or its state.
  const locale = followSystem(useLocales())
  const [view, setView] = useState<StartView>()
  /** `undefined`: no refusal since the app started. Kept in memory, so it holds until the app is closed. */
  const [refusedBelow, setRefusedBelow] = useState<null | string>()
  /** An address was confirmed just now, so its account has no profile yet. */
  const [newAccount, setNewAccount] = useState(false)
  /** The session ended without the person signing out: the first screen says so until the next sign-in. */
  const [endedByItself, setEndedByItself] = useState(false)
  /** Nothing but the signed-out pages has shown since the app's start. False for good once another view has. */
  const [opensApp, setOpensApp] = useState(true)

  const check = () =>
    void start().then((next) => {
      if (next.show !== 'signIn') setOpensApp(false)
      setView(next)
    })

  useEffect(() => {
    events.outdated = (minVersion) => setRefusedBelow(minVersion ?? null)
    // Nothing shows while the account's database closes: sign-in waits for the cleared device.
    events.leaving = () => setView(undefined)
    events.signedOut = (byItself) => {
      setEndedByItself((held) => held || byItself)
      setView({ show: 'signIn' })
    }
    check()
  }, [])

  const screen = () => {
    if (view == null) return null
    if (view.show === 'tryAgain') {
      return <TryAgain key={locale} onRetry={check} />
    }
    if (view.show === 'signIn') {
      return (
        <SignedOutStack
          endedByItself={endedByItself}
          flows={flows}
          locale={locale}
          onSignedIn={(confirmed) => {
            setEndedByItself(false)
            setNewAccount(confirmed)
            check()
          }}
          opensApp={opensApp}
        />
      )
    }
    return (
      <SignedIn account={view.account} key={view.account} storedToken={view.token}>
        <LocationProvider>
          <PlacesProvider>
            <UploadProgress>
              <Screens
                account={view.account}
                completeProfile={flows.completeProfile}
                locale={locale}
                newAccount={newAccount}
                onShown={() => void push.sync()}
                onSignOut={() => void app.signOut({ discard: true })}
                sessionEnded={app.sessionEnded}
              />
            </UploadProgress>
            <UpdateNotice build={VERSION} key={locale} refusedBelow={refusedBelow} signOut={<SignOutButton />} />
            <ToastHost>
              <RefusalNotices locale={locale} />
            </ToastHost>
          </PlacesProvider>
        </LocationProvider>
        <ConfirmHost />
      </SignedIn>
    )
  }
  return (
    <AppTheme>
      <View {...swallowsOutsideTap} style={{ flex: 1 }}>
        {screen()}
      </View>
    </AppTheme>
  )
}

// `npm run storybook` shows the stories with no sign-in. A dynamic import, so that other builds drop the module.
const STORIES = process.env.EXPO_PUBLIC_STORYBOOK_ENABLED === 'true'
export default STORIES ? lazy(() => import('../../.rnstorybook')) : Layout

// No story would end it.
if (!STORIES) holdSplash()

/** Nothing stored: a database file left behind is removed before sign-in shows. */
async function start(): Promise<StartView> {
  const next = await guard(store)
  if (next.show === 'signIn') await app.wipe().catch(() => undefined)
  return next
}
