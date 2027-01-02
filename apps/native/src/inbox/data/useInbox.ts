// fallow-ignore-file unused-file -- the inbox's page reads it (#2029)
import { INBOX_SQL } from '@grnyte/shared/powersync/sql'
import { usePowerSync, useStatus } from '@powersync/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useEventContext } from '../../feed/context/useEventContext'
import { useSignedIn } from '../../sync/collections'
import { answerOf } from '../../sync/read/answer'
import { useRead } from '../../sync/read/useRead'
import { toInboxRow, type StoredNotification } from './row'
import { markInboxRead } from './save'
import { inboxState } from './state'
import { left, newVisit, seen, shown } from './visit'

// A row draws what it is about from guidebook, activity, media and member rows, as in the PWA.
const INBOX_STREAMS = ['inbox', 'guidebook', 'region_activity', 'media', 'members']
/** A sync writes to these tables many times without changing a notification: the same rows draw nothing again. */
const SAME_ROWS = { compareBy: ({ row }: { row: string }) => row, keyBy: ({ row }: { row: string }) => row }

/** The inbox, live from the device: the newest 50 notifications aimed at the reader. `inFront`: whether the reader sees
 *  it, as a page can be mounted unseen. A visit lasts while it is in front, and marks read what it showed. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its rules have tests, checked on devices
export function useInbox({ inFront }: { inFront: boolean }) {
  const db = usePowerSync()
  const status = useStatus()
  const { account, openedAt } = useSignedIn()
  const context = useEventContext()
  const [visit, setVisit] = useState(newVisit)

  const answer = answerOf(status, INBOX_STREAMS, openedAt)
  const read = useRead<{ row: string }>(INBOX_SQL, [], answer === 'answered', SAME_ROWS)
  const stored = useMemo(() => read.data.map(({ row }) => JSON.parse(row) as StoredNotification), [read.data])

  // Set while rendering, so that no frame shows a row as read that the visit saw unread.
  if (inFront) {
    const met = seen(visit, stored)
    // Offline on a phone whose streams never all arrived, the rows show as new and leaving marks them.
    const next = answer === 'unanswered' ? met : shown(met, stored, answer === 'answered' && read.answered).visit
    if (next !== visit) setVisit(next)
  }

  useEffect(() => {
    if (visit.sent > 0) void markInboxRead(db, account, visit.sent)
  }, [account, db, visit.sent])

  const latest = useRef({ stored, visit })
  useEffect(() => {
    latest.current = { stored, visit }
  })
  useEffect(() => {
    if (!inFront) return
    return () => {
      const upTo = left(latest.current.visit, latest.current.stored)
      if (upTo != null) void markInboxRead(db, account, upTo)
      setVisit(newVisit())
    }
  }, [account, db, inFront])

  // By hand, as the compiler does not hold them: each write of a sync would map the whole list again.
  const rows = useMemo(
    () => stored.flatMap((row) => toInboxRow(row, context, visit.unread.has(row.nid)) ?? []),
    [context, stored, visit.unread],
  )

  return {
    /** Reads again after `failed`. */
    retry: read.retry,
    rows,
    state: inboxState(read, answer, rows.length),
  }
}
