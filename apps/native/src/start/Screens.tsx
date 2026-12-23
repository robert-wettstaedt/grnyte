import { usePowerSync, useStatus } from '@powersync/react'
import { useEffect, useEffectEvent, useRef, useState } from 'react'
import type { Flows } from '../auth/flows'
import { ProfileScreen } from '../auth/screens/ProfileScreen'
import type { LegalPage } from '../auth/ui/TermsLine'
import { ExploreProvider } from '../map/explore/state'
import { MapLayersProvider } from '../map/layers/state'
import type { Locale } from '../paraglide/runtime'
import { essentialsSynced } from '../sync/essentials'
import { AppStack } from './AppStack'

/**
 * The app, or the profile step for an account without a profile once its own rows have synced.
 * A new account shows the step at once; an account that completed it is never asked again.
 */
export function Screens({
  account,
  completeProfile,
  locale,
  newAccount,
  onOpenLegal,
  onShown,
  onSignOut,
  sessionEnded,
}: {
  account: string
  completeProfile: Flows['completeProfile']
  locale: Locale
  newAccount: boolean
  onOpenLegal: (page: LegalPage) => void
  /** The app itself shows, not the profile step: an account without a profile cannot register for push. */
  onShown: () => void
  onSignOut: () => void
  /** Whether the open account's session ended for good; the app is then already signing out. */
  sessionEnded: () => Promise<boolean>
}) {
  const database = usePowerSync()
  const status = useStatus()
  const synced = essentialsSynced(status)
  /** A row that arrives after the first read, as when the profile was completed elsewhere, ends the step. */
  const syncedAt = status.lastSyncedAt?.getTime()
  const [profile, setProfile] = useState<'done' | 'missing' | 'unknown'>(newAccount ? 'missing' : 'unknown')

  // Whether the session ended, asked once and not on every sync tick. An account confirmed just now is not asked.
  const ended = useRef(newAccount ? Promise.resolve(false) : undefined)
  // Read once the stream has synced: a watched query still holds its older, empty answer at that moment.
  useEffect(() => {
    if (!synced) return
    let live = true
    // A deleted account's leftover sign-in syncs no profile either: it is signed out, not asked for one.
    const read = async (row: unknown) => {
      if (row != null) return 'done'
      return (await (ended.current ??= sessionEnded())) ? undefined : 'missing'
    }
    void database
      .getOptional('select nid from users where auth_user_fk = ?', [account])
      .then(read)
      .then((next) => {
        if (live && next != null) setProfile((held) => (held === 'done' ? held : next))
      })
    return () => {
      live = false
    }
  }, [account, database, sessionEnded, synced, syncedAt])

  const shown = profile !== 'missing'
  const whenShown = useEffectEvent(onShown)
  useEffect(() => {
    if (shown) whenShown()
  }, [shown])

  if (shown)
    return (
      <MapLayersProvider>
        <ExploreProvider>
          <AppStack key={locale} />
        </ExploreProvider>
      </MapLayersProvider>
    )
  return (
    <ProfileScreen
      key={locale}
      onOpenLegal={onOpenLegal}
      onSignOut={onSignOut}
      onSubmit={async (values) => {
        const answer = await completeProfile(values)
        if (answer.ok) setProfile('done')
        return answer.ok ? undefined : answer.refusal
      }}
    />
  )
}
