// First: the modules below need what it installs when they load.
import '../polyfills'
import { useLocales } from 'expo-localization'
import { lazy, useEffect, useState } from 'react'
import { Linking } from 'react-native'
import { guard, type StartView } from '../auth/guard'
import { SignedOut } from '../auth/screens/SignedOut'
import type { LegalPage } from '../auth/ui/TermsLine'
import { followSystem } from '../i18n/locale'
import { PlacesProvider } from '../map/place/places'
import { Screens } from '../start/Screens'
import { SignedIn } from '../start/SignedIn'
import { TryAgain } from '../start/TryAgain'
import { API_ORIGIN, app, events, flows, push, store, VERSION } from '../sync/native'
import { SignOutButton } from '../temp/signout/SignOutButton'
import { UpdateNotice } from '../temp/update/UpdateNotice'
import { AppTheme } from '../theme/AppTheme'
import { ConfirmHost } from '../ui/confirm/ConfirmHost'
import { UploadProgress } from '../ui/pill/upload/UploadProgress'
import { RefusalNotices } from '../ui/refusals/refusals'
import { ToastHost } from '../ui/toast/ToastHost'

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

  const check = () => void start().then(setView)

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
        <SignedOut
          endedByItself={endedByItself}
          flows={flows}
          locale={locale}
          onOpenLegal={openLegal}
          onSignedIn={(confirmed) => {
            setEndedByItself(false)
            setNewAccount(confirmed)
            check()
          }}
        />
      )
    }
    return (
      <SignedIn account={view.account} key={view.account} storedToken={view.token}>
        <PlacesProvider>
          <UploadProgress>
            <Screens
              account={view.account}
              completeProfile={flows.completeProfile}
              locale={locale}
              newAccount={newAccount}
              onOpenLegal={openLegal}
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
        <ConfirmHost />
      </SignedIn>
    )
  }
  return <AppTheme>{screen()}</AppTheme>
}

const openLegal = (page: LegalPage) => void Linking.openURL(`${API_ORIGIN}/legal/${page}`)

// `npm run storybook` shows the stories with no sign-in. A dynamic import, so that other builds drop the module.
export default process.env.EXPO_PUBLIC_STORYBOOK_ENABLED === 'true' ? lazy(() => import('../../.rnstorybook')) : Layout

/** Nothing stored: a database file left behind is removed before sign-in shows. */
async function start(): Promise<StartView> {
  const next = await guard(store)
  if (next.show === 'signIn') await app.wipe().catch(() => undefined)
  return next
}
