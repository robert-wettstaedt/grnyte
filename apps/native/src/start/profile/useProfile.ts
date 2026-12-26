import { usePowerSync, useStatus } from '@powersync/react'
import { useEffect, useRef, useState } from 'react'
import type { Flows } from '../../auth/flows'
import { essentialsSynced } from '../../sync/read/essentials'
import { profileOf, type Profile } from './profileOf'

/** Whether the open account has a profile, read from the device, and the call that completes it. */
export function useProfile({
  account,
  completeProfile,
  newAccount,
  sessionEnded,
}: {
  account: string
  completeProfile: Flows['completeProfile']
  /** Confirmed just now: the step shows at once. */
  newAccount: boolean
  /** Whether the open account's session ended for good; the app is then already signing out. */
  sessionEnded: () => Promise<boolean>
}) {
  const database = usePowerSync()
  const status = useStatus()
  const synced = essentialsSynced(status)
  /** A row that arrives after the first read, as when the profile was completed elsewhere, ends the step. */
  const syncedAt = status.lastSyncedAt?.getTime()
  const [profile, setProfile] = useState<Profile>(newAccount ? 'missing' : 'unknown')

  // Whether the session ended, asked once and not on every sync tick. An account confirmed just now is not asked.
  const ended = useRef(newAccount ? Promise.resolve(false) : undefined)
  // Read at the start and again once the stream has synced: a watched query still holds its older, empty answer then.
  useEffect(() => {
    if (profile === 'done') return
    let live = true
    // A deleted account's leftover sign-in syncs no profile either: it is signed out, not asked for one.
    const read = async (row: unknown) => {
      const next = profileOf(row != null, synced)
      return next === 'missing' && (await (ended.current ??= sessionEnded())) ? undefined : next
    }
    void database
      .getOptional('select nid from users where auth_user_fk = ?', [account])
      .then(read)
      .then((next) => {
        // A step that shows stays until its row arrives: `unknown` never takes it away again.
        if (live && next != null && next !== 'unknown') setProfile((held) => (held === 'done' ? held : next))
      })
    return () => {
      live = false
    }
  }, [account, database, profile, sessionEnded, synced, syncedAt])

  const complete = async (values: Parameters<Flows['completeProfile']>[0]) => {
    const answer = await completeProfile(values)
    if (!answer.ok) return answer.refusal
    setProfile('done')
    return undefined
  }
  return { complete, profile }
}
