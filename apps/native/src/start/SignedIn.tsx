import { PowerSyncContext } from '@powersync/react'
import { useState, type ReactNode } from 'react'
import { SignedInContext } from '../sync/collections'
import { app } from '../sync/native'
import { ProfileCheck } from './ProfileCheck'

/** The account from the guard, never from the auth client's first event, whose session is empty after a kept renewal. */
export function SignedIn({
  account,
  children,
  onNoProfile,
}: {
  account: string
  children: ReactNode
  onNoProfile: (line: string) => void
}) {
  const [db] = useState(() => app.start(account))
  const [signedIn] = useState(() => {
    const collections = app.collections()
    const openedAt = app.openedAt()
    if (collections == null || openedAt == null) throw new Error('no account is open')
    return { account, collections, openedAt }
  })
  return (
    <PowerSyncContext.Provider value={db}>
      <SignedInContext.Provider value={signedIn}>
        {children}
        <ProfileCheck account={account} onMissing={onNoProfile} />
      </SignedInContext.Provider>
    </PowerSyncContext.Provider>
  )
}
