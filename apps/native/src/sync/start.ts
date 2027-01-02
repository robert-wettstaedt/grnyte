import { checkSession, type SessionAuth, type StoredSession } from '@grnyte/shared/app/checkSession'
import { buildCollections, type Collections } from '@grnyte/shared/powersync/collections'
import { deviceSchema } from '@grnyte/shared/powersync/localTables'
import { createUploader, queuedChanges, queuedWrites } from '@grnyte/shared/queue/queue'
import { nativeQueueable, READ_STATE } from '@grnyte/shared/queue/queueable'
import {
  SyncStreamConnectionMethod,
  type AbstractPowerSyncDatabase,
  type PowerSyncBackendConnector,
  type Schema,
  type SyncOptions,
} from '@powersync/common'
import { isOffline } from './read/offline'
import { caughtUp } from './write/caughtUp'
import { createDirect, type Write } from './write/direct'
import { createSend } from './write/send'

/** Median first sync on 2026-12-22, HTTP against WebSocket: 5.4 s against 10.0 s on Android, 2.5 s against 6.8 s on iOS. */
export const TRANSPORT = SyncStreamConnectionMethod.HTTP
/** Away longer than this, the sync stream may be dead without saying so: connect again. */
const RECONNECT_AFTER_MS = 3000
/** How long the sync may stay silent after an upload before its stream counts as dead. */
const CONFIRM_MS = 10_000
/** How long a sign-out waits for queued writes to go, as the PWA. */
const DRAIN_MS = 5000
/** How long a background run waits for the queue: short, so the system never has to cut the run off. */
const BACKGROUND_MS = 25_000
/** How long the profile step waits for the auth service to say whether the session still stands. */
const CHECK_MS = 5000
/** How long a close waits for the screens' live queries to let go of the collections. */
const LEAVE_MS = 2000

export interface StartDeps {
  apiOrigin: string
  /** Tells `listener` when the app comes to the foreground (`true`) or leaves it. Answers how to stop. */
  appState: (listener: (active: boolean) => void) => () => void
  auth: SessionAuth<StoredSession> & { onAuthStateChange(listener: (event: string) => void): unknown }
  /** How long a saved direct write waits for the sync. */
  catchUpMs?: number
  checkMs?: number
  /** Deletes every cached image. */
  clearImages: () => Promise<void>
  confirmMs?: number
  /** A test shortens the retry delays here. */
  connection?: SyncOptions
  database: {
    /** The account's own file. */
    open(account: string, schema: Schema): AbstractPowerSyncDatabase
    /** Deletes every account's database file, with its `-wal` and `-shm`. */
    remove(): Promise<void>
  }
  drainMs?: number
  /** Closes the open connections, so that no request waits on one from before a network change. */
  dropConnections: () => void
  endpoint: string
  fetch: typeof globalThis.fetch
  /** A renewal of the session that failed on the old network must not hold up the next. */
  forgetFailedRenewal: () => Promise<void>
  /** The app's language now, sent with every write. */
  language: () => string
  leaveMs?: number
  /** The account's database is about to close: the signed-in screens must go. */
  leaving: () => void
  /** Tells `listener` the system's network state, repeats included, and whether it reaches the internet. */
  network: (listener: (state: string, reachable: boolean) => void) => void
  now: () => number
  /** A refused request said this build is too old. */
  outdated: (minVersion: string | undefined) => void
  /** A queued write ended refused; its answer is in `db`'s `write_outcomes`. Not awaited. */
  refused: (db: AbstractPowerSyncDatabase, ...told: Parameters<Refused>) => void
  /** The changes queued as the app leaves the foreground, and `0` once an upload or a wipe leaves none. */
  remind: (queued: number) => void
  /** The device was cleared: show sign-in. `ended`: an open account's session ended without the person asking. */
  signedOut: (ended: boolean) => void
  store: { clear(): Promise<void> }
  transport?: SyncStreamConnectionMethod
  version: string
}

type Refused = NonNullable<Parameters<typeof createUploader>[0]['refused']>

/** The app's PowerSync start: one account's database open at a time, cleared when its session ends. */
export function createStart(deps: StartDeps) {
  let open:
    | undefined
    | {
        account: string
        /** Counts the app as away from now, unless it already is. */
        away: () => void
        collections: Collections
        db: AbstractPowerSyncDatabase
        openedAt: number
        reconnect: () => void
        stop: () => void
        /** The upload in flight, settled once it has told what it left. */
        uploading?: Promise<void>
        write: Write
      }
  let transport = deps.transport ?? TRANSPORT
  let wiping: Promise<void> | undefined
  /** The device was cleared, and no account has signed in or opened since. */
  let cleared = false
  let signingOut: Promise<'signedOut' | { left: 'unknown' | number }> | undefined

  const session = async () => {
    const { data, error } = await deps.auth.getSession()
    if (error != null) throw error
    return data.session == null ? undefined : { token: data.session.access_token, userId: data.session.user.id }
  }

  /** A collection stopped under a reader, or after its database closed, fails: readers first, the close last. */
  const stopCollections = async (collections: Collections) => {
    const all = Object.values(collections)
    // A hook's live query lets go of its collection when it is garbage collected, not when its screen unmounts.
    for (let waited = 0; waited < (deps.leaveMs ?? LEAVE_MS); waited += 20) {
      await new Promise((resolve) => setTimeout(resolve, 20))
      if (all.every((collection) => collection.subscriberCount === 0)) break
    }
    await Promise.allSettled(all.map((collection) => collection.cleanup()))
  }

  /** Takes the open account off at once: nothing counts its queue or reminds of it from here. */
  const take = () => {
    const closing = open
    open = undefined
    closing?.stop()
    return closing
  }

  /** Stream disconnected, collections stopped. Answers the database, still open. */
  const detach = async (closing: typeof open, leaving?: () => void) => {
    if (closing == null) return undefined
    // Disconnected first: a stream that outlives the session asks for a token there is none for.
    await closing.db.disconnect().catch(() => undefined)
    // Asked after the disconnect, which can wait on a running upload: the screens stay up until then.
    leaving?.()
    await stopCollections(closing.collections)
    return closing.db
  }

  const stop = async () => {
    const db = await detach(take())
    await db?.close()
  }

  /** Clears the device: the open database, every database file, the stored session. Sends nothing. */
  const wipe = () =>
    (wiping ??= (async () => {
      const closing = take()
      deps.remind(0)
      // First, and again at the end: a clear cut short by the app's end must not leave a session to start from.
      await deps.store.clear().catch(() => undefined)
      const db = await detach(closing, deps.leaving)
      // A failed clear must not keep the files: they are deleted next.
      await db?.disconnectAndClear().catch(() => undefined)
      await db?.close().catch(() => undefined)
      // After the screens: a photo still on one would be written back.
      await deps.clearImages().catch(() => undefined)
      try {
        // A file that will not go must not keep the session: opening the next account's database removes it.
        await deps.database.remove().catch(() => undefined)
        await deps.store.clear()
        cleared = open == null
      } finally {
        deps.signedOut(closing != null && signingOut == null)
      }
    })().finally(() => void (wiping = undefined)))

  /** Settles once a wipe in flight has ended, however it ended. */
  const wiped = async () => void (await wiping?.catch(() => undefined))

  // The auth client awaits its subscribers, and a wipe waits for an upload that may be waiting on the client.
  deps.auth.onAuthStateChange((event) => {
    // A session handed over with an expired token is renewed first, and only that is told.
    if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') cleared = false
    // A renewal from before a sign-out can be refused after it: a second wipe would take the next person's session.
    if (event === 'SIGNED_OUT' && !cleared) void wipe()
  })

  let networkState: string | undefined
  deps.network((state, reachable) => {
    if (state === networkState) return
    const first = networkState == null
    networkState = state
    // The state the app started in changed nothing, but with no internet the first attempt can take half a minute to fail.
    if (first && reachable) return
    open?.reconnect()
  })

  /** Waits for the queue to empty, then answers the changes still worth a question. */
  const drain = async (db: AbstractPowerSyncDatabase, ms = deps.drainMs ?? DRAIN_MS): Promise<'unknown' | number> => {
    try {
      for (let waited = 0; waited < ms && (await queuedWrites(db)) > 0; waited += 100) {
        await new Promise((resolve) => setTimeout(resolve, 100))
      }
      // Read marks are not worth a question (`sync/offline-writes`).
      const left = await queuedChanges(db, READ_STATE)
      // A wipe that took the database meanwhile deletes them: nothing to ask about.
      return open?.db === db ? left : 0
    } catch {
      // A database that cannot be read cannot say what is queued: the person decides. One a wipe closed
      // meanwhile holds nothing to ask about.
      return open?.db === db ? 'unknown' : 0
    }
  }

  /** Opens `account`'s database, connects it and sends its queue. */
  const start = (account: string): AbstractPowerSyncDatabase => {
    if (open?.account === account) return open.db
    cleared = false
    const db = deps.database.open(account, deviceSchema)
    // No Undo toast survives the app's end: its answers would never be pruned.
    void db.execute('delete from undo_pins').catch(() => undefined)
    const send = createSend({
      account,
      apiOrigin: deps.apiOrigin,
      check: (refused) => checkSession(deps.auth, { refused, userId: account }),
      fetch: deps.fetch,
      language: deps.language,
      readSession: session,
      version: deps.version,
    })
    const upload = createUploader({
      entries: nativeQueueable,
      outdated: deps.outdated,
      refused: (...told) => deps.refused(db, ...told),
      send,
    })
    const write = createDirect({
      caughtUp: () => caughtUp(db, deps.catchUpMs),
      dropped: () => stream,
      now: deps.now,
      offline: () => isOffline(db.currentStatus),
      outdated: deps.outdated,
      send,
      uuid: () => crypto.randomUUID(),
    })
    // Read marks are not worth a reminder either.
    const queued = () => queuedChanges(db, READ_STATE)
    const connector: PowerSyncBackendConnector = {
      // No token right now (offline past its expiry, a store that cannot be read) is not a sign-out.
      fetchCredentials: async () => {
        const stored = await session().catch(() => undefined)
        return stored?.userId === account ? { endpoint: deps.endpoint, token: stored.token } : null
      },
      uploadData: (database) => {
        // Stands still while a write is queued, so any later value is a sync from after the upload.
        const before = syncedAt()
        // A failed upload may still have sent the last change worth a reminder.
        const told = upload(database).finally(async () => {
          if ((await queued().catch(() => undefined)) === 0) deps.remind(0)
        })
        void told.then(
          () => watch(before),
          () => undefined,
        )
        if (open?.db === db) open.uploading = told.catch(() => undefined)
        return told
      },
    }
    // Checkpoint requests, as the PWA.
    const connect = () =>
      db
        .connect(connector, { checkpointMode: 'requests', connectionMethod: transport, ...deps.connection })
        .catch(() => undefined)
    let stream = 0
    const reconnect = () => {
      stream++
      // First: the disconnect waits for an upload that runs on them.
      deps.dropConnections()
      void db.disconnect().then(async () => {
        await deps.forgetFailedRenewal()
        if (open?.db === db) void connect()
      })
    }

    const syncedAt = () => db.currentStatus.lastSyncedAt?.getTime()
    const loaded = () => db.currentStatus.downloadProgress?.downloadedOperations
    /** Connects again when the sync neither completes nor loads anything: `connected` stays true on a dead stream. */
    const watch = (before: number | undefined) => {
      const [watched, loadedBefore] = [stream, loaded()]
      setTimeout(async () => {
        // While a write is queued, a sync that completes does not count, so silence says nothing.
        const left = await queuedWrites(db).catch(() => 1)
        if (left > 0 || open?.db !== db || stream !== watched || !db.connected || syncedAt() !== before) return
        if (loaded() === loadedBefore) reconnect()
        else watch(before)
      }, deps.confirmMs ?? CONFIRM_MS)
    }

    let leftAt: number | undefined
    const stopListening = deps.appState((active) => {
      if (!active) {
        leftAt = deps.now()
        // A database closed or wiped meanwhile has nothing to remind of.
        return void queued().then(
          (left) => open?.db === db && deps.remind(left),
          () => undefined,
        )
      }
      // A write held for an app update is tried again on every return.
      upload.resume()
      const away = leftAt == null ? 0 : deps.now() - leftAt
      leftAt = undefined
      if (away > RECONNECT_AFTER_MS) reconnect()
    })

    open = {
      account,
      away: () => void (leftAt ??= deps.now()),
      collections: buildCollections(db),
      db,
      // In whole seconds, as the sync stamps its streams.
      openedAt: Math.floor(deps.now() / 1000) * 1000,
      reconnect,
      stop: stopListening,
      write,
    }
    upload.resume()
    void connect()
    return db
  }

  return {
    /** A run the system grants while the app is not on screen: sends `account`'s queue and answers the changes left. */
    background: async (account: string, ms = BACKGROUND_MS) => {
      // A wipe deletes the file this would open, and the run must not end before the wipe has.
      if (wiping != null) return wiped().then(() => 0)
      // A suspended app's stream may be dead without saying so.
      if (open?.account === account) open.reconnect()
      const db = start(account)
      // The system suspends the app after the run: the next return connects again.
      open?.away()
      const left = await drain(db, ms)
      // The run ends here, so the upload first says what it left and whether one was refused.
      if (left === 0 && open?.db === db) await open.uploading
      await wiped()
      return left
    },

    /** The open account's collections, for live queries. */
    collections: () => open?.collections,

    /** The open database, for reads. */
    database: () => open?.db,
    /** When it opened: a stream synced since then has caught up. */
    openedAt: () => open?.openedAt,

    /**
     * Whether the open account's session is gone for the auth service, as a deleted account's is: asked with a
     * renewal, and a definitive refusal clears the device. No answer in time, or one that proves nothing, is `false`.
     */
    sessionEnded: (ms = deps.checkMs ?? CHECK_MS): Promise<boolean> => {
      const account = open?.account
      // No account, but a wipe in flight: it took the account this asks about.
      if (account == null) return Promise.resolve(wiping != null)
      const checked = (async () => {
        const refused = (await session().catch(() => undefined))?.token
        // An expired session renews on that read: refused there, the wipe is already running or done.
        if (refused == null) return wiping != null || open?.account !== account
        return (await checkSession(deps.auth, { refused, userId: account }).catch(() => undefined)) === 'signedOut'
      })()
      return Promise.race([checked, new Promise<boolean>((resolve) => setTimeout(resolve, ms, false))])
    },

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

    start,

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

    /** The open account's own direct write: called after its account closed, it sends nothing. */
    write: () => open?.write,
  }
}
