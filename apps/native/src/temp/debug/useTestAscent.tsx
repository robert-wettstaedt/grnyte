import { enqueue, queuedWrites } from '@grnyte/shared/queue/queue'
import { sharedQueueable } from '@grnyte/shared/queue/queueable'
import { usePowerSync, useQuery, useStatus } from '@powersync/react'
import { useEffect, useRef, useState } from 'react'
import { Button } from 'react-native'
import { useSignedIn } from '../../sync/collections'
import { ThemedText } from '../../theme/ThemedText'
import { soloRoutes } from './soloRoutes'
import { clear, read, write } from './stored'

const KEY = 'debug.ascent'

/** The offline ascent: one test ascent through the queue, and the delete of that ascent only. */
export function useTestAscent() {
  const db = usePowerSync()
  const status = useStatus()
  const { account } = useSignedIn()
  const offered = useSoloRoutes(account)
  /** The logged ascent's device id, kept across a closed app. */
  const [ascent, setAscent] = useState<string>()
  const [queued, setQueued] = useState(0)
  const row = useQuery<{ pending: null | number }>('select pending from ascents where id = ?', [ascent ?? '']).data[0]

  useEffect(() => void read<string | undefined>(KEY, undefined).then(setAscent), [])
  useEffect(
    () => void queuedWrites(db).then(setQueued),
    [db, ascent, status.lastSyncedAt, status.dataFlowStatus.uploading],
  )

  const logging = useRef(false)
  const log = async (route: { nid: number }) => {
    // A second press before the first is stored would leave an ascent this screen cannot delete.
    if (logging.current) return
    logging.current = true
    try {
      const { id } = await db.get<{ id: string }>('select uuid() as id')
      const args = {
        dateTime: new Date().toISOString().slice(0, 10),
        routeId: String(route.nid),
        type: 'attempt',
        uuid: id,
      }
      await enqueue(db, 'ascents.create', sharedQueueable['ascents.create']!, args as never, account)
      await write(KEY, id)
      setAscent(id)
    } catch (error) {
      logging.current = false
      throw error
    }
  }
  const remove = async () => {
    // Nothing to delete after a sign-out that discarded it: only forget the id.
    if (row != null)
      await enqueue(db, 'ascents.delete', sharedQueueable['ascents.delete']!, { id: ascent } as never, account)
    await clear(KEY)
    logging.current = false
    setAscent(undefined)
  }

  const state = row == null ? 'not on this device' : row.pending === 1 ? 'queued' : 'on the server'
  const controls =
    ascent != null ? (
      <Button onPress={() => void remove()} title={row == null ? 'Forget the test ascent' : 'Delete the test ascent'} />
    ) : offered.length === 0 ? (
      <ThemedText>No route in a region of your own (or still syncing).</ThemedText>
    ) : (
      offered
        .slice(0, 3)
        .map((route) => (
          <Button key={route.nid} onPress={() => void log(route)} title={`Log a test ascent on route ${route.nid}`} />
        ))
    )

  return { controls, lines: [`ascent: ${ascent == null ? 'none' : state}, writes queued: ${queued}`] }
}

/** The routes of regions the account is alone in. */
function useSoloRoutes(account: string) {
  const status = useStatus()
  const me = useQuery<{ nid: number }>('select nid from users where auth_user_fk = ?', [account]).data[0]?.nid
  const members = useQuery<{ is_active: number; region_fk: number; user_fk: number }>(
    'select is_active, region_fk, user_fk from region_members',
  )
  const routes = useQuery<{ nid: number; region_fk: number }>('select nid, region_fk from routes')
  const activitySynced =
    status.forStream({ name: 'region_activity', parameters: null })?.subscription.hasSynced === true
  return soloRoutes({ activitySynced, me, members: members.data, routes: routes.data })
}
