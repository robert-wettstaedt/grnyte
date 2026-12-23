import en from '@grnyte/shared/messages/en'
import { usePowerSync, useStatus } from '@powersync/react'
import { useEffect } from 'react'
import { app } from '../sync/native'

/** An account without a profile once its own rows have synced is signed out: those flows are the web app's for now. */
export function ProfileCheck({ account, onMissing }: { account: string; onMissing: (line: string) => void }) {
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
