import { PowerSyncContext } from '@powersync/react'
import { useState, type ReactNode } from 'react'
import { Platform } from 'react-native'
import { AppBadge } from '../inbox/data/AppBadge'
import { AccountMedia } from '../media/AccountMedia'
import { SignedInContext } from '../sync/collections'
import { API_ORIGIN, app, STREAM_HOST } from '../sync/native'
import { useToken } from '../sync/token'

/** The account from the guard, never from the auth client's first event, whose session is empty after a kept renewal. */
export function SignedIn({
  account,
  children,
  storedToken,
}: {
  account: string
  children: ReactNode
  storedToken: string | undefined
}) {
  const token = useToken(storedToken)
  const [db] = useState(() => app.start(account))
  const [signedIn] = useState(() => {
    const collections = app.collections()
    const openedAt = app.openedAt()
    const write = app.write()
    if (collections == null || openedAt == null || write == null) throw new Error('no account is open')
    return { account, collections, isOpen: () => app.database() === db, openedAt, write }
  })
  return (
    <PowerSyncContext.Provider value={db}>
      <SignedInContext.Provider value={signedIn}>
        {Platform.OS === 'ios' ? <AppBadge /> : null}
        <AccountMedia account={account} apiOrigin={API_ORIGIN} streamHost={STREAM_HOST} token={token}>
          {children}
        </AccountMedia>
      </SignedInContext.Provider>
    </PowerSyncContext.Provider>
  )
}
