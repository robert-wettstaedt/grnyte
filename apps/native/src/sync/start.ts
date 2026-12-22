import { checkSession, type SessionAuth, type StoredSession } from '@grnyte/shared/app/checkSession'
import { deviceSchema } from '@grnyte/shared/powersync/localTables'
import { createUploader, queuedChanges, queuedWrites } from '@grnyte/shared/queue/queue'
import { READ_STATE, sharedQueueable } from '@grnyte/shared/queue/queueable'
import {
  SyncStreamConnectionMethod,
  type AbstractPowerSyncDatabase,
  type PowerSyncBackendConnector,
  type Schema,
  type SyncOptions,
} from '@powersync/common'
import { createSend } from './send'

/** Median first sync on 2026-12-22, HTTP against WebSocket: 5.4 s against 10.0 s on Android, 2.5 s against 6.8 s on iOS. */
export const TRANSPORT = SyncStreamConnectionMethod.HTTP
/** Away longer than this, the sync stream may be dead without saying so: connect again. */
const RECONNECT_AFTER_MS = 3000
/** How long a sign-out waits for queued writes to go, as the PWA. */
const DRAIN_MS = 5000

export interface StartDeps {
  apiOrigin: string
  /** Tells `listener` when the app comes to the foreground (`true`) or leaves it. Answers how to stop. */
  appState: (listener: (active: boolean) => void) => () => void
  auth: SessionAuth<StoredSession> & { onAuthStateChange(listener: (event: string) => void): unknown }
  /** A test shortens the retry delays here. */
  connection?: SyncOptions
  database: {
    /** The account's own file. */
    open(account: string, schema: Schema): AbstractPowerSyncDatabase
    /** Deletes every account's database file, with its `-wal` and `-shm`. */
    remove(): Promise<void>
  }
  drainMs?: number
  endpoint: string
  fetch: typeof globalThis.fetch
  now: () => number
  /** A refused request said this build is too old. */
  outdated: (minVersion: string | undefined) => void
  /** The device was cleared: show sign-in. */
  signedOut: () => void
  store: { clear(): Promise<void> }
  transport?: SyncStreamConnectionMethod
  version: string
}

/** The app's PowerSync start: one account's database open at a time, cleared when its session ends. */
export function createStart(deps: StartDeps) {
  let open: undefined | { account: string; db: AbstractPowerSyncDatabase; reconnect: () => void; stop: () => void }
  let transport = deps.transport ?? TRANSPORT
  let wiping: Promise<void> | undefined
  let signingOut: Promise<'signedOut' | { left: 'unknown' | number }> | undefined

  const session = async () => {
    const { data, error } = await deps.auth.getSession()
    if (error != null) throw error
    return data.session == null ? undefined : { token: data.session.access_token, userId: data.session.user.id }
  }

  const stop = async () => {
    const closing = open
    open = undefined
    closing?.stop()
    await closing?.db.disconnect()
    await closing?.db.close()
  }

  /** Clears the device: the open database, every database file, the stored session. Sends nothing. */
  const wipe = () =>
    (wiping ??= (async () => {
      const closing = open
      open = undefined
      closing?.stop()
      // A failed clear must not keep the files: they are deleted next.
      await closing?.db.disconnectAndClear().catch(() => undefined)
      await closing?.db.close().catch(() => undefined)
      try {
        // A file that will not go must not keep the session: opening the next account's database removes it.
        await deps.database.remove().catch(() => undefined)
        await deps.store.clear()
      } finally {
        deps.signedOut()
      }
    })().finally(() => void (wiping = undefined)))

  // The auth client awaits its subscribers, and a wipe waits for an upload that may be waiting on the client.
  deps.auth.onAuthStateChange((event) => {
    if (event === 'SIGNED_OUT') void wipe()
  })

  /** Waits for the queue to empty, then answers the changes still worth a question. */
  const drain = async (db: AbstractPowerSyncDatabase): Promise<'unknown' | number> => {
    try {
      for (let waited = 0; waited < (deps.drainMs ?? DRAIN_MS) && (await queuedWrites(db)) > 0; waited += 100) {
        await new Promise((resolve) => setTimeout(resolve, 100))
      }
      // Read marks are not worth a question (`sync/offline-writes`).
      return await queuedChanges(db, READ_STATE)
    } catch {
      // A database that cannot be read cannot say what is queued: the person decides. One a wipe closed
      // meanwhile holds nothing to ask about.
      return open?.db === db ? 'unknown' : 0
    }
  }

  return {
    /** The open database, for reads. */
    database: () => open?.db,

    /** Ends this device's session and clears it. Answers the changes not uploaded yet instead, unless `discard`. */
    signOut: ({ discard = false } = {}) =>
      // One at a time: a second press must not send a second sign-out that settles after the next sign-in.
      (signingOut ??= (async () => {
        const left = discard || open == null ? 0 : await drain(open.db)
        if (left !== 0) return { left }
        // Aborted after 5 s by the client's fetch; whether it reached the service or not, the device is cleared.
        await deps.auth.signOut({ scope: 'local' }).catch(() => undefined)
        await wipe()
        return 'signedOut' as const
      })().finally(() => void (signingOut = undefined))),

    /** Opens `account`'s database, connects it and sends its queue. */
    start: (account: string): AbstractPowerSyncDatabase => {
      if (open?.account === account) return open.db
      const db = deps.database.open(account, deviceSchema)
      const upload = createUploader({
        entries: sharedQueueable,
        outdated: deps.outdated,
        send: createSend({
          account,
          apiOrigin: deps.apiOrigin,
          check: (refused) => checkSession(deps.auth, { refused, userId: account }),
          fetch: deps.fetch,
          readSession: session,
          version: deps.version,
        }),
      })
      const connector: PowerSyncBackendConnector = {
        // No token right now (offline past its expiry, a store that cannot be read) is not a sign-out.
        fetchCredentials: async () => {
          const stored = await session().catch(() => undefined)
          return stored?.userId === account ? { endpoint: deps.endpoint, token: stored.token } : null
        },
        uploadData: upload,
      }
      // Checkpoint requests, as the PWA.
      const connect = () =>
        db
          .connect(connector, { checkpointMode: 'requests', connectionMethod: transport, ...deps.connection })
          .catch(() => undefined)
      const reconnect = () => void db.disconnect().then(() => (open?.db === db ? connect() : undefined))

      let leftAt: number | undefined
      const stopListening = deps.appState((active) => {
        if (!active) return void (leftAt = deps.now())
        // A write held for an app update is tried again on every return.
        upload.resume()
        const away = leftAt == null ? 0 : deps.now() - leftAt
        leftAt = undefined
        if (away > RECONNECT_AFTER_MS) reconnect()
      })

      open = { account, db, reconnect, stop: stopListening }
      upload.resume()
      void connect()
      return db
    },

    stop,

    /** The transport in use, and a switch that reconnects on another: the early run measures both. */
    transport: (next?: SyncStreamConnectionMethod) => {
      if (next != null && next !== transport) {
        transport = next
        open?.reconnect()
      }
      return transport
    },

    wipe,
  }
}
