// First: the modules below need what it installs when they load.
import '../polyfills'
import en from '@grnyte/shared/messages/en'
import { buildCollections } from '@grnyte/shared/powersync/collections'
import { PowerSyncContext, usePowerSync, useStatus } from '@powersync/react'
import { Stack } from 'expo-router'
import { useEffect, useState } from 'react'
import { Button, Text, View } from 'react-native'
import { guard, type StartView } from '../auth/guard'
import { SignedInContext } from '../sync/collections'
import { app, events, store, VERSION } from '../sync/native'
import { SignIn } from '../temp/signin/SignIn'
import { SignOutButton } from '../temp/signin/SignOutButton'
import { UpdateNotice } from '../temp/update/UpdateNotice'

export default function Layout() {
  const [view, setView] = useState<StartView>()
  /** `undefined`: no refusal since the app started. Kept in memory, so it holds until the app is closed. */
  const [refusedBelow, setRefusedBelow] = useState<null | string>()
  const [line, setLine] = useState<string>()

  /** Nothing stored: a database file left behind is removed before sign-in shows. */
  const check = async () => {
    const next = await guard(store)
    if (next.show === 'signIn') await app.wipe().catch(() => undefined)
    setView(next)
  }

  useEffect(() => {
    events.outdated = (minVersion) => setRefusedBelow(minVersion ?? null)
    events.signedOut = () => setView({ show: 'signIn' })
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sets state only after the store read resolves
    void check()
  }, [])

  if (view == null) return null
  if (view.show === 'tryAgain') {
    return (
      <View style={{ flex: 1, gap: 12, justifyContent: 'center', padding: 24 }}>
        <Text testID="storeUnreadable">{en.auth_storeUnreadable}</Text>
        <Button onPress={() => void check()} title={en.common_retry} />
      </View>
    )
  }
  if (view.show === 'signIn') {
    return (
      <SignIn
        line={line}
        onSignedIn={() => {
          setLine(undefined)
          void check()
        }}
      />
    )
  }
  return <SignedIn account={view.account} key={view.account} onNoProfile={setLine} refusedBelow={refusedBelow} />
}

/** An account without a profile once its own rows have synced is signed out: those flows are the web app's for now. */
function Profile({ account, onMissing }: { account: string; onMissing: (line: string) => void }) {
  const database = usePowerSync()
  const synced = useStatus().forStream({ name: 'essentials', parameters: null })?.subscription.hasSynced === true

  // Read once the stream has synced: a watched query still holds its older, empty answer at that moment.
  useEffect(() => {
    if (!synced) return
    let live = true
    void database.getOptional('select nid from users where auth_user_fk = ?', [account]).then((row) => {
      if (!live || row != null) return
      onMissing(en.auth_finishInWebApp)
      void app.signOut({ discard: true })
    })
    return () => {
      live = false
    }
  }, [account, database, onMissing, synced])
  return null
}

/** The account from the guard, never from the auth client's first event, whose session is empty after a kept renewal. */
function SignedIn({
  account,
  onNoProfile,
  refusedBelow,
}: {
  account: string
  onNoProfile: (line: string) => void
  refusedBelow?: null | string
}) {
  const [db] = useState(() => app.start(account))
  const [signedIn] = useState(() => ({ account, collections: buildCollections(db) }))
  return (
    <PowerSyncContext.Provider value={db}>
      <SignedInContext.Provider value={signedIn}>
        <Stack screenOptions={{ headerShown: false }} />
        <UpdateNotice build={VERSION} refusedBelow={refusedBelow} signOut={<SignOutButton />} />
        <Profile account={account} onMissing={onNoProfile} />
      </SignedInContext.Provider>
    </PowerSyncContext.Provider>
  )
}
