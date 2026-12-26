import { useEffect, useEffectEvent } from 'react'
import { ActivityIndicator, View } from 'react-native'
import type { Flows } from '../auth/flows'
import { ProfileScreen } from '../auth/screens/ProfileScreen'
import { ExploreProvider } from '../map/explore/state'
import { MapLayersProvider } from '../map/layers/state'
import { m } from '../paraglide/messages'
import type { Locale } from '../paraglide/runtime'
import { useTheme } from '../theme/useTheme'
import { AppStack } from './AppStack'
import { useProfile } from './profile/useProfile'
import { SplashExit } from './splash/SplashExit'

/**
 * The app, or the profile step for an account without a profile. Until the device knows which, neither shows.
 * A new account shows the step at once; an account that completed it is never asked again.
 */
export function Screens({
  account,
  completeProfile,
  locale,
  newAccount,
  onShown,
  onSignOut,
  sessionEnded,
}: {
  account: string
  completeProfile: Flows['completeProfile']
  locale: Locale
  newAccount: boolean
  /** The app itself shows, not the profile step: an account without a profile cannot register for push. */
  onShown: () => void
  onSignOut: () => void
  /** Whether the open account's session ended for good; the app is then already signing out. */
  sessionEnded: () => Promise<boolean>
}) {
  const colors = useTheme()
  const { complete, profile } = useProfile({ account, completeProfile, newAccount, sessionEnded })
  const shown = profile === 'done'
  const whenShown = useEffectEvent(onShown)
  useEffect(() => {
    if (shown) whenShown()
  }, [shown])

  const page = () => {
    // Not the app: an account without a profile would see it for a moment, and could use it.
    if (profile === 'unknown') {
      return (
        <View style={{ alignItems: 'center', backgroundColor: colors.background, flex: 1, justifyContent: 'center' }}>
          <ActivityIndicator accessibilityLabel={m.common_syncing()} color={colors.tint} />
        </View>
      )
    }
    if (shown)
      return (
        <MapLayersProvider>
          <ExploreProvider>
            <AppStack key={locale} />
          </ExploreProvider>
        </MapLayersProvider>
      )
    return <ProfileScreen key={locale} onSignOut={onSignOut} onSubmit={complete} />
  }
  return (
    <>
      {page()}
      <SplashExit stands={profile !== 'unknown'} />
    </>
  )
}
