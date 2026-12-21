import { browser } from '$app/environment'
import { parseConflicts } from '$lib/components/forms/seed/was'
import type { ResumeState } from '$lib/components/status/statusBar'
import { m } from '$lib/paraglide/messages'
import type { ConnectionName } from '$lib/sync/resource/connection'
import { isOnline, reportConnectionState, withdrawConnectionState } from '$lib/ui/connectivity/online.svelte'
import {
  localStoreLoaded,
  markStoreLoaded,
  markStoreWarm,
  markSynced,
  trackSyncFor,
  type SyncStamp,
} from '$lib/ui/connectivity/sync.svelte'
import { notifyUndo, provideQueuedUndo } from '$lib/ui/context/toast/toast'
import { deviceSchema } from '@grnyte/shared/powersync/localTables'
import { appSchema } from '@grnyte/shared/powersync/schema'
import { placedSubject, subjectKey, type SubjectTable } from '@grnyte/shared/queue/keys'
import {
  queuedChanges,
  queuedIntents,
  queuedWrites,
  requeueGroup,
  settle,
  type Refusal,
} from '@grnyte/shared/queue/queue'
import { READ_STATE } from '@grnyte/shared/queue/queueable'
import {
  PowerSyncDatabase,
  SyncStreamConnectionMethod,
  type PowerSyncBackendConnector,
  type SyncStatus,
} from '@powersync/web'
import type { Session } from '@supabase/supabase-js'
import { SvelteSet } from 'svelte/reactivity'
import { queueable } from '../queue/contract/queueable'
import { queuedKey } from '../queue/queuedOnDevice'
import { pinAnswer, releaseAnswer, undoSnapshot } from '../queue/undo'
import { lockWaits } from './lock'
import { namedSubject, type ShownRefusal } from './namedSubject'
import { isStale, RESUME_SHOW_MS, RESUME_STALL_MS, resumeState } from './resume'

/** Every account file starts with this, so a sign-out can find the ones it did not open. */
const FILE_PREFIX = 'grnyte-'
/** How long a sign-out waits for queued writes to go before it asks. */
const DRAIN_MS = 5000

/** Where the service is. The start-up reads it from the environment, which only exists inside SvelteKit's runtime. */
export interface PowerSyncSettings {
  endpoint: string
  /** Sends the queued writes; PowerSync applies no checkpoint while any is left. */
  upload: PowerSyncBackendConnector['uploadData']
}

let settings: PowerSyncSettings = { endpoint: '', upload: async () => {} }
let db = $state.raw<PowerSyncDatabase | undefined>(undefined)
let userId: string | undefined
let cleared = Promise.resolve()
/** Stops the open database's status listener, so nothing it reports reaches the next account. */
let stopWatching = () => {}
// Raw: PowerSync hands over a new status object on every change and never mutates one.
let status = $state.raw<SyncStatus | undefined>(undefined)
/** The stamps this account has written since its file was opened, so each is written once. */
let stamped: SyncStamp[] = []
/** What the online flag was last told of the open account, and the checkpoint that was newest then. */
let reported: undefined | { checkpoint: number; connected: boolean }
/** When the open file was opened: a stream's `lastSyncedAt` before it is a previous session's, read off disk. */
let openedAt = 0
/** Subscriptions (keyed by {@link streamKey}) synced this session and copied into the collections; the persisted
 *  `hasSynced` promises neither. */
let confirmed = $state.raw<readonly string[]>([])
let confirming: string[] = []
/** This tab's collections' own tracking tables. Desktop tabs share one connection; others' stay out of the count. */
let trackedTables: () => string[] = () => []
/** Another tab holds the file, so it does not open here. */
let blocked = $state(false)
/** Runs while the store is loading or unconnected. */
let lockTimer: ReturnType<typeof setInterval> | undefined
/** Unconnected because another tab holds the sync, which says nothing of the network: the report is taken back. */
let withheld = false
/** `at` is wall-clock, to compare with `lastSyncedAt`; `t` and `connectedT` are `performance.now()`, for durations. */
let returned = $state.raw<undefined | { at: number; connectedT: number; hiddenFor: number; t: number }>(undefined)
/** Bumped just after the bar's show delay and the stall limit pass, so `resumeStatus` is read again. */
let resumeClock = $state(0)
let resumeTimers: ReturnType<typeof setTimeout>[] = []
/** Wall-clock: a monotonic clock may stop while the device sleeps, and a locked phone must count as away. */
let hiddenAt: number | undefined
let watchingVisibility = false
let releasingOnHide = false
/** PowerSync's database workers, ended as the page leaves: a close is async and Safari freezes the page first. */
const databaseWorkers: Worker[] = []
// WebKit holds the end of a `fetch` sync stream until more bytes come: the next keepalive, 20 s later.
// Checkpoint requests let a write wait for its own result (`catchUp`); the whole sync then depends on that endpoint.
const CONNECT = { checkpointMode: 'requests' as const, connectionMethod: SyncStreamConnectionMethod.WEB_SOCKET }
/** Restarts the open account's sync: a fresh stream always delivers a checkpoint, a frozen one may never. */
let restartSync = () => {}
let staleReturn = () => {}
/** One listener per change-marker table, set by the engine start, which runs again on every token refresh. */
// eslint-disable-next-line svelte/prefer-svelte-reactivity -- nothing reads it reactively
const markerListeners = new Map<string, () => void>()
// eslint-disable-next-line svelte/prefer-svelte-reactivity -- nothing reads it reactively
const movedWhileHidden = new Set<string>()
let stopMarkers = () => {}
let refused = $state.raw<ShownRefusal[]>([])
let refusedRead = $state(false)
/** Refusals discarded while their Undo toast is up: hidden everywhere, deleted once it closes. */
const discarded = new SvelteSet<string>()
let stopRefusals = () => {}
let rereadRefusals = () => {}
/** The subjects (`routes:4`) of the intents still on the device. */
let queuedSubjects = $state.raw<readonly string[]>([])
let stopQueued = () => {}
let rereadQueued = () => {}
/** The person's queued changes, read marks aside, and the most queued since the queue was last empty. */
let changeCount = $state(0)
let drainTotal = $state(0)
type MarkerTable = keyof typeof appSchema.props
/** A busy region moves its marker often; every move asks the server. */
const MARKER_THROTTLE_MS = 1000
/** A region sync writes the entity tables in batches; the queue needs no reread per batch. */
const QUEUED_THROTTLE_MS = 300

/** Removes every account's local data from this device, open or not. */
export async function clearPowerSync(): Promise<void> {
  const open = userId == null ? [] : [fileName(userId)]
  await closeCurrent()
  userId = undefined
  // `databases()` is missing before Firefox 126: then only the file this page opened is known.
  const files =
    'databases' in indexedDB
      ? (await indexedDB.databases()).map((info) => info.name ?? '').filter((name) => name.startsWith(FILE_PREFIX))
      : open
  const deleted = await Promise.all(files.map((name) => deleteUnrefused(name)))
  const left = files.filter((_, i) => !deleted[i])
  if (left.length > 0) throw new Error(`account files left: ${left.join(', ')}`)
}

/** Closes the open database and deletes this account's file: cleared rows stay readable in its freed pages. Only
 *  that file: a second tab may have another account's open. */
export async function dropAccount(id: string): Promise<void> {
  await cleared
  try {
    await closeCurrent()
  } finally {
    await deleteUnrefused(fileName(id))
  }
}

const fileName = (id: string) => `${FILE_PREFIX}${id}.sqlite`
const sharedOnAndroid = () => typeof SharedWorker !== 'undefined' && /Android/i.test(navigator.userAgent)
const threadsKey = (id: string) => `grnyte-threads-${id}`

type StreamParameters = null | Record<string, unknown>

/** Where the open account lists its closed threads (`threads.ts`); gone with the account's file. */
export function closedThreadsKey(): string | undefined {
  return userId == null ? undefined : threadsKey(userId)
}

provideQueuedUndo((writeId) => ({
  pin: () => pinAnswer(getPowerSync(), writeId),
  release: () => releaseAnswer(getPowerSync(), writeId),
  snapshot: (fallback) => undoSnapshot(getPowerSync(), writeId, fallback),
}))

export function getPowerSync(): PowerSyncDatabase {
  if (db == null) throw new Error('PowerSync is not initialized: initPowerSync(session) must run first')
  return db
}

/**
 * Opens (or keeps) the signed-in account's database and connects it. `accessToken` is asked on every connect and
 * reconnect, so a token refreshed while the app was in the background is used without anyone pushing it.
 */
export function initPowerSync(
  session: null | Session | undefined,
  accessToken: () => Promise<string | undefined>,
  options: PowerSyncSettings,
): void {
  if (!browser) return
  settings = options
  if (db != null && userId !== session?.user.id) {
    // A reload follows every sign-out; this covers a switch that skips it.
    cleared = closeCurrent().catch((error: unknown) => console.error('[powersync] clear failed', error))
  }
  userId = session?.user.id
  if (session == null || db != null) return

  releaseOnPageHide()
  // The default IndexedDB store, not OPFS: on iOS Safari a reload left the previous page holding the OPFS file and
  // the new page never finished a sync (design D5, client store).
  const opened = new PowerSyncDatabase({
    // The SDK turns it off on Android by user agent; Chrome 148 has SharedWorker, and one sync per tab hung the second.
    database: { dbFilename: fileName(session.user.id), ...(sharedOnAndroid() && { enableMultiTabs: true }) },
    schema: deviceSchema,
  })
  db = opened
  stamped = []
  openedAt = Date.now()
  confirmed = []
  confirming = []
  trackSyncFor(session.user.id)
  // Every late callback checks it still belongs to the open account: a switch closes this one asynchronously.
  const current = () => db === opened
  const authId = session.user.id
  void opened
    .waitForReady()
    .then(async () => {
      // Open is not read: the live queries take seconds more on a phone, and offline that gap looked like a cold store.
      const row = current() ? await opened.getOptional('select 1 from users where auth_user_fk = ?', [authId]) : null
      if (!current()) return
      if (row != null) markStoreWarm()
      markStoreLoaded()
      report()
      // A mirror written before a crash, or before the file was evicted, may say anything.
      await noteQueued()
      // No Undo toast survives a reload.
      await opened.execute('delete from undo_pins')
    })
    .catch((error: unknown) => console.error('[powersync] local read failed', error))
  observe(opened.currentStatus)
  stopWatching = opened.registerListener({ statusChanged: (next) => current() && observe(next) })
  watchMarkers(opened)
  watchRefusals(opened)
  watchQueued(opened)

  const connector: PowerSyncBackendConnector = {
    fetchCredentials: async () => {
      const token = await accessToken()
      return token == null ? null : { endpoint: settings.endpoint, token }
    },
    uploadData: (database) => settings.upload(database).finally(() => void noteQueued()),
  }
  void cleared
    .then(() => (current() ? opened.connect(connector, CONNECT) : undefined))
    .catch((error: unknown) => console.error('[powersync] connect failed', error))
  restartSync = () =>
    void opened
      .disconnect()
      .then(() => (current() ? opened.connect(connector, CONNECT) : undefined))
      .catch((error: unknown) => console.error('[powersync] reconnect failed', error))
  watchVisibility()
  askLocks()
}

/** Tells `callback` when `table`, a change marker, changes in the open account's database; one per table. */
export function onMarkerMove(table: MarkerTable, callback: () => void): void {
  const known = markerListeners.has(table)
  markerListeners.set(table, callback)
  // The engine start runs again on every token refresh; a known table's watch already reads the new callback.
  if (db != null && !known) watchMarkers(db)
}

/** One listener, not a list: the engine start that sets it runs again on every token refresh. */
export function onStaleReturn(callback: () => void): void {
  staleReturn = callback
}

/** Reactive. Whether an account's database is open; false from the moment a close begins. */
export function powerSyncOpen(): boolean {
  return db != null
}

export function powerSyncStatus(): SyncStatus | undefined {
  return status
}

export function registerCollections(database: PowerSyncDatabase, tables: () => string[]): void {
  if (database === db) trackedTables = tables
}

/** `idle` unless the open account returned to the foreground stale and has not caught up (design D14). */
export function resumeStatus(): ResumeState {
  void resumeClock
  if (returned == null) return 'idle'
  const now = performance.now()
  return resumeState({
    checkpoint: (status?.lastSyncedAt?.getTime() ?? 0) > returned.at,
    hiddenFor: returned.hiddenFor,
    since: now - returned.t,
    // A dropped stream is the hold's to report as reconnecting, not a stall.
    sinceConnected: status?.connected === true ? now - returned.connectedT : 0,
  })
}

/** Reactive. The account's file has not opened because another tab holds it. */
export function storeBlocked(): boolean {
  return blocked && !localStoreLoaded()
}

/** Whether `stream` has synced in this session and every collection has taken its rows in: only then is an
 *  empty result an answer online. */
export function streamConfirmed(stream: string, parameters?: StreamParameters): boolean {
  return confirmed.includes(streamKey(stream, parameters))
}

/** Reactive. Everything short of connected is one name: PowerSync flips between two while it backs off. Before the
 *  store is loaded there is nothing to say. */
export function syncConnection(): ConnectionName {
  return localStoreLoaded() && status?.connected === false ? 'connecting' : 'connected'
}

/** Reactive. The members stream has synced, so a user row still missing is a former member, not a slow one. */
export function usersSettled(): boolean {
  return status?.forStream({ name: 'members', parameters: null })?.subscription.hasSynced === true
}

/** Stops, clears and closes the open account's database, so its file can be deleted or another one opened. */
async function closeCurrent(): Promise<void> {
  stopWatching()
  stopWatching = () => {}
  stopMarkers()
  stopMarkers = () => {}
  stopRefusals()
  stopRefusals = () => {}
  rereadRefusals = () => {}
  refused = []
  refusedRead = false
  stopQueued()
  stopQueued = () => {}
  rereadQueued = () => {}
  queuedSubjects = []
  changeCount = 0
  drainTotal = 0
  movedWhileHidden.clear()
  const closing = db
  db = undefined
  trackedTables = () => []
  confirmed = []
  confirming = []
  returned = undefined
  reported = undefined
  status = undefined
  withheld = false
  blocked = false
  stopAskingLocks()
  restartSync = () => {}
  await closing?.disconnectAndClear()
  await closing?.close()
}

function confirmOnce(opened: NonNullable<typeof db>, key: string): void {
  if (confirmed.includes(key) || confirming.includes(key)) return
  confirming.push(key)
  copiedIn(opened)
    .then(() => {
      // `forgetGone` took it off `confirming` if the subscription left meanwhile.
      if (db === opened && confirming.includes(key)) confirmed = [...confirmed, key]
    })
    .catch(() => {
      if (db === opened) confirming = confirming.filter((other) => other !== key)
    })
}

/** `since` 0 takes any sync: another tab holding the sync writes what it syncs into this same file. */
function confirmStreams(next: SyncStatus, since = openedAt): void {
  const opened = db
  if (opened == null) return
  const subscriptions = (next.syncStreams ?? []).map(({ subscription }) => subscription)
  forgetGone(subscriptions.map(({ name, parameters }) => streamKey(name, parameters)))
  for (const { lastSyncedAt, name, parameters } of subscriptions) {
    if (lastSyncedAt != null && lastSyncedAt.getTime() >= since) confirmOnce(opened, streamKey(name, parameters))
  }
}

/** An evicted or expired subscription took its rows with it; held again, it confirms again. */
function forgetGone(present: string[]): void {
  const kept = (key: string) => !key.includes(':') || present.includes(key)
  if (!confirmed.every(kept)) confirmed = confirmed.filter(kept)
  confirming = confirming.filter(kept)
}

/** A subscription's identity: the bare name for a default stream, as the SDK's `forStream` matches parameters. */
function streamKey(name: string, parameters?: StreamParameters): string {
  return parameters == null ? name : `${name}:${JSON.stringify(parameters)}`
}

const CATCH_UP_LIMIT_MS = 5_000
const CATCH_UP_RETRY_MS = 1_000
/** A failing checkpoint fails every write's wait alike, so once per page is enough. */
let catchUpLogged = false

/** Resolves once the open database holds everything the server committed before this call, readable by screens,
 *  or after `CATCH_UP_LIMIT_MS`. */
export async function catchUp(): Promise<void> {
  const opened = db
  // A sign-out mid-write closed it, or the sync is down: waiting would only add the limit to every save.
  if (opened == null || !opened.currentStatus.connected) return
  const ended = new AbortController()
  const caughtUp = (async () => {
    const checkpoint = await opened.requestCheckpoint()
    await checkpoint.waitForSync({ signal: ended.signal })
    await copiedIn(opened, ended.signal)
  })().catch((error: unknown) => {
    // Aborted means the limit ended the wait: a slow sync, not a failure.
    if (catchUpLogged || ended.signal.aborted) return
    catchUpLogged = true
    // A held upload error (a queued write stuck on a failing upload) fails every wait until an upload succeeds.
    console.error('[powersync] a write did not wait for its sync; screens catch up as data arrives', error)
  })
  let timer: ReturnType<typeof setTimeout> | undefined
  const limit = new Promise<void>((resolve) => (timer = setTimeout(resolve, CATCH_UP_LIMIT_MS)))
  await Promise.race([caughtUp, limit])
  clearTimeout(timer)
  ended.abort()
}

/** {@link catchUp} without its limit: outlasts a sync that is down or failing, and ends early only when aborted or when
 *  the account's database closes. */
export async function untilCaughtUp(signal: AbortSignal): Promise<void> {
  const opened = db
  let checkpoint: Awaited<ReturnType<PowerSyncDatabase['requestCheckpoint']>> | undefined
  while (opened != null && db === opened && !signal.aborted) {
    try {
      if (opened.currentStatus.connected) {
        // Kept over a reconnect: a new one each time asks for more, which a slow sync may never reach.
        checkpoint ??= await opened.requestCheckpoint()
        await checkpoint.waitForSync({ signal })
        return await copiedIn(opened, signal)
      }
    } catch {
      // Tried again below.
    }
    await new Promise((resolve) => setTimeout(resolve, CATCH_UP_RETRY_MS))
  }
}

/** Resolves once no collection has changes left to take in. Each copies through a temp table it empties, so
 *  synced rows are not yet readable while one holds a row. Under the write lock: temp tables are per connection. */
async function copiedIn(opened: PowerSyncDatabase, signal?: AbortSignal): Promise<void> {
  for (let wait = 50; ; wait = Math.min(wait * 2, 1000)) {
    if (signal?.aborted) return
    const names = trackedTables()
    const pending = await opened.writeLock(async (tx) => {
      const tables = await tx.getAll<{ name: string }>(
        `SELECT name FROM sqlite_temp_master WHERE type = 'table' AND name IN (${names.map(() => '?').join(',')})`,
        names,
      )
      let rows = 0
      for (const { name } of tables) rows += (await tx.get<{ n: number }>(`SELECT count(*) AS n FROM "${name}"`)).n
      return rows
    })
    if (pending === 0) return
    await new Promise((resolve) => setTimeout(resolve, wait))
  }
}

const LOCK_ASK_MS = 1_000
/** A slow phone's own worker may need this long for the file. */
const BLOCKED_AFTER_MS = 3_000

/** Asked again and again: the SDK requests the sync lock only some time after a status says unconnected. */
function askLocks(): void {
  lockTimer ??= setInterval(() => void readLocks().catch(() => undefined), LOCK_ASK_MS)
}

/** Long enough to catch a mis-tap; the edit stays on the device until then. */
const DISCARD_TOAST_MS = 8000

/** Unanswered by then, a delete is queued behind another tab's blocked one, which fires no event of its own. */
const DELETE_QUEUED_MS = 300

/** Online, a row the device marked `pending` with no intent of its subject left is waiting for the server's copy.
 *  A device row's queued create and edits name its `uuid`, not its negative `nid`. */
export function awaitsServer(table: SubjectTable, id: number | string | undefined, uuid?: string): boolean {
  const keys = uuid == null ? [subjectKey(table, id)] : [subjectKey(table, id), subjectKey(table, uuid), uuid]
  return status?.connected === true && !keys.some((key) => queuedSubjects.includes(key))
}

/** Hides a refused edit at once and deletes it once its toast closes, unless Undo brought it back first. */
export function discardRefusal(id: string): void {
  discarded.add(id)
  notifyUndo({
    duration: DISCARD_TOAST_MS,
    message:
      refused.find((row) => row.id === id)?.dependents == null ? m.queued_discarded() : m.queued_discardedCreate(),
    onClose: (undone) => {
      if (!undone) void dismissRefusal(id)
    },
    onUndo: () => discarded.delete(id),
  })
}

/** Forgets a refusal once the person has seen it. */
export async function dismissRefusal(id: string): Promise<void> {
  if (db != null) await settle(db, id)
}

/** Mirrors the open account's count of queued changes (read marks aside) where a page without its database can read it. */
export async function noteQueued(): Promise<void> {
  const opened = db
  const account = userId
  if (opened == null || account == null) return
  const count = await queuedChanges(opened, READ_STATE)
  if (db === opened) localStorage.setItem(queuedKey(account), String(count))
}

/** Gives queued writes a few seconds to go while online, then mirrors what is left: a sign-out is about to ask. */
export async function refreshQueued(): Promise<void> {
  const opened = db
  if (opened == null) return
  const until = Date.now() + DRAIN_MS
  while (isOnline() && Date.now() < until && (await queuedWrites(opened)) > 0) {
    await new Promise((resolve) => setTimeout(resolve, 250))
  }
  await noteQueued()
}

/** Reactive. How many changes the open account has queued, read marks aside. */
export const queuedCount = () => changeCount

/** Reactive. Which of the changes queued since the queue was last empty is being sent: `done` counts from 1. */
export const uploadProgress = () =>
  changeCount === 0 ? undefined : { done: drainTotal - changeCount + 1, total: drainTotal }

/** Reactive. The open account's refused writes, oldest first. */
export function refusals(): readonly ShownRefusal[] {
  return discarded.size === 0 ? refused : refused.filter((refusal) => !discarded.has(refusal.id))
}

/** Reactive. The open account's refused writes have been read once (or none is open), so a page may lay out
 *  around them. */
export function refusalsAnswered(): boolean {
  return db == null || refusedRead
}

/** Queues again the writes kept with refused create `id`, once its add form queued it again. */
export async function requeueRefusal(id: string): Promise<void> {
  if (db != null && userId != null) await requeueGroup(db, id, queueable, userId)
}

/** False only if refused within the wait. Blocked or queued is true: it completes once the last connection closes,
 *  for PowerSync's shared sync worker when the page goes. A later refusal is logged. */
function deleteUnrefused(name: string): Promise<boolean> {
  // Its queue and closed threads go with it. Every account file's deletion passes here.
  const account = name.slice(FILE_PREFIX.length, -'.sqlite'.length)
  localStorage.removeItem(queuedKey(account))
  localStorage.removeItem(threadsKey(account))
  return new Promise((resolve) => {
    let answered = false
    const answer = (deleted: boolean) => {
      answered = true
      resolve(deleted)
    }
    const request = indexedDB.deleteDatabase(name)
    request.onsuccess = request.onblocked = () => answer(true)
    request.onerror = () =>
      answered ? console.error('[powersync] account file left', name, request.error) : answer(false)
    setTimeout(() => answer(true), DELETE_QUEUED_MS)
  })
}

/** The stall limit counts from a re-established connection: offline, nothing can arrive (design D14). */
function noteReconnect(next: SyncStatus): void {
  if (returned == null || !next.connected || status?.connected === true) return
  returned = { ...returned, connectedT: performance.now() }
  rereadAfter(RESUME_STALL_MS)
}

/** An upload pass that ended may have settled intents. */
function noteUploadEnd(next: SyncStatus): void {
  if (status?.dataFlowStatus?.uploading === true && next.dataFlowStatus?.uploading !== true) rereadQueued()
}

/** Takes a status in and writes the stamps the shell reads: the essentials (priority 0), then everything. */
function observe(next: SyncStatus): void {
  if (next === status) return
  noteReconnect(next)
  // A checkpoint may have taken a refused write's subject off the device, and with it the offer to reopen.
  if (next.lastSyncedAt?.getTime() !== status?.lastSyncedAt?.getTime()) rereadRefusals()
  noteUploadEnd(next)
  status = next
  confirmStreams(next)
  report()
  const reached: SyncStamp[] = []
  if (next.statusForPriority(0)?.hasSynced) reached.push('reference')
  if (next.hasSynced) reached.push('guidebook', 'personal')
  for (const stamp of reached) {
    if (stamped.includes(stamp)) continue
    stamped.push(stamp)
    markSynced(stamp)
  }
}

const syncedHere = () => localStoreLoaded() && status?.connected === true && confirmed.length > 0

async function readLocks(): Promise<void> {
  const opened = db
  if (opened == null || userId == null || syncedHere()) {
    stopAskingLocks()
    return
  }
  const waits = await lockWaits(fileName(userId))
  if (db !== opened) return
  if (waits.sync && status != null) confirmStreams(status, 0)
  blocked = waits.file && Date.now() - openedAt >= BLOCKED_AFTER_MS
  withholdWhile(waits.sync)
}

/**
 * Safari keeps a page it left alive for back and forward, and its database worker keeps the file's lock, so the tab's
 * next page never opens the store. Ending the worker frees the lock at once; a restored page reloads to open it again.
 */
function releaseOnPageHide(): void {
  if (releasingOnHide || typeof Worker === 'undefined') return
  releasingOnHide = true
  const Native = globalThis.Worker
  // The SDK spawns its worker itself (named `powersync-<file>`); wrapping the constructor keeps its URL and bundling.
  globalThis.Worker = class extends Native {
    constructor(url: string | URL, options?: WorkerOptions) {
      super(url, options)
      if (options?.name?.startsWith('powersync-')) databaseWorkers.push(this)
    }
  }
  let ended = false
  addEventListener('pagehide', () => {
    for (const worker of databaseWorkers.splice(0)) {
      worker.terminate()
      ended = true
    }
  })
  // A shared worker (multi-tab, Chrome's default) is not wrapped and survives, so that page needs no reload.
  addEventListener('pageshow', (event) => event.persisted && ended && location.reload())
}

/** Tells the online flag. A status may be raised locally on a socket that has not noticed it died, so the same
 *  connection is told again only with a newer checkpoint. After an `offline` event only a reconnect clears it. */
function report(): void {
  if (status == null || !localStoreLoaded()) return
  const { connected } = status
  const checkpoint = status.lastSyncedAt?.getTime() ?? 0
  if (reported?.connected === connected && checkpoint <= reported.checkpoint) return
  reported = { checkpoint, connected }
  if (connected) withheld = false
  else askLocks()
  reportConnectionState({ name: connected ? 'connected' : 'connecting' })
}

/** Past the limit, so a coarsened clock (Firefox rounds to 100 ms) cannot read it just short. */
function rereadAfter(ms: number): void {
  resumeTimers.push(setTimeout(() => (resumeClock += 1), ms + 100))
}

function stopAskingLocks(): void {
  clearInterval(lockTimer)
  lockTimer = undefined
}

/** Each marker table watched on its own: PowerSync names a change by its internal table, not the one asked for. */
function watchMarkers(opened: PowerSyncDatabase): void {
  stopMarkers()
  const stops = [...markerListeners.keys()].map((table) =>
    opened.onChange(
      {
        onChange: () => {
          if (db !== opened) return
          if (document.visibilityState === 'hidden') movedWhileHidden.add(table)
          else markerListeners.get(table)?.()
        },
      },
      { tables: [table], throttleMs: MARKER_THROTTLE_MS },
    ),
  )
  stopMarkers = () => stops.forEach((stop) => stop())
}

/** Reread when an intent is queued (it writes its row in the same transaction) or a pass settles it. */
function watchQueued(opened: PowerSyncDatabase): void {
  let latest = 0
  const read = async () => {
    const asked = ++latest
    const intents = await queuedIntents(opened)
    // An edit's subject, and the uuid a create names, so its row's form does not wait on it.
    const subjects = intents
      .flatMap((intent) => {
        const entry = queueable[intent.name]
        const args = JSON.parse(intent.args) as never
        return [entry?.subject?.(args), entry?.creates?.(args), ...(entry?.places?.(args) ?? []).map(placedSubject)]
      })
      .filter((subject) => subject != null)
    // A slower older read must not overwrite a newer one; an equal list keeps every reader still.
    if (db !== opened || asked !== latest || subjects.join() === queuedSubjects.join()) return
    queuedSubjects = subjects
  }
  rereadQueued = () => void read().catch((error: unknown) => console.error('[powersync] queue unread', error))
  rereadQueued()
  const stopSubjects = opened.onChange(
    { onChange: rereadQueued },
    {
      tables: ['areas', 'ascents', 'blocks', 'queued_rows', 'routes', 'topos', 'write_outcomes'],
      throttleMs: QUEUED_THROTTLE_MS,
    },
  )
  const count = async () => {
    const changes = await queuedChanges(opened, READ_STATE)
    if (db !== opened) return
    changeCount = changes
    drainTotal = changes === 0 ? 0 : Math.max(drainTotal, changes)
  }
  const recount = () => void count().catch((error: unknown) => console.error('[powersync] queue uncounted', error))
  recount()
  // The upload table itself: an enqueue and a sent write each change it, whatever rows they touch.
  const stopCount = opened.onChange({ onChange: recount }, { tables: ['ps_crud'], throttleMs: QUEUED_THROTTLE_MS })
  stopQueued = () => {
    stopSubjects()
    stopCount()
  }
}

function watchRefusals(opened: PowerSyncDatabase): void {
  const read = async () => {
    const kept = await opened.getAll<Omit<Refusal, 'conflicts'> & { cause: null | string; conflicts?: null | string }>(
      `select id, name, args, message, field, cause, conflicts from write_outcomes where status = 'refused' order by created_at`,
    )
    const rows = kept.map(({ conflicts, ...row }) => ({ ...row, conflicts: parseConflicts(conflicts) }))
    // One notice per root: a write refused with its create goes under it while that refusal is still shown.
    const shown = new Set(rows.map((row) => row.id))
    const isRoot = (row: (typeof rows)[number]) => row.cause == null || !shown.has(row.cause)
    const reopen = (row: Refusal) => queueable[row.name]?.reopen(JSON.parse(row.args) as never, opened, row.field)
    const textOf = (row: Refusal) => queueable[row.name]?.text?.(JSON.parse(row.args) as never)
    const subjectOf = async (row: Refusal) => {
      const subject = await queueable[row.name]?.describe?.(JSON.parse(row.args) as never, opened)
      return subject == null ? undefined : namedSubject(subject)
    }
    const withHrefs = await Promise.all(
      rows.filter(isRoot).map(async ({ cause: _, ...row }) => {
        const group = [row, ...rows.filter((other) => other.cause === row.id)]
        const texts = group.map(textOf).filter((text) => !!text)
        const text = texts.length > 0 ? texts.join('\n\n') : undefined
        // Each edit carries the whole form, so Open restores the newest; the root's id keys the notice and Dismiss.
        const edits = queueable[row.name]?.subject == null ? undefined : group.map((write) => write.args)
        const args = edits?.at(-1) ?? row.args
        const dependents = queueable[row.name]?.keepsGroup ? group.length - 1 : undefined
        return { ...row, args, dependents, href: await reopen(row), subject: await subjectOf(row), text, writes: edits }
      }),
    )
    if (db !== opened) return
    if (withHrefs.length > 0 || refused.length > 0) refused = withHrefs
    refusedRead = true
  }
  // Answered even when unread: a detail page waiting on the answer would otherwise wait for good.
  rereadRefusals = () =>
    void read()
      .catch((error: unknown) => console.error('[powersync] refusals unread', error))
      .finally(() => (refusedRead = db === opened || refusedRead))
  rereadRefusals()
  stopRefusals = opened.onChange({ onChange: read }, { tables: ['write_outcomes'] })
}

/** Safari freezes a hidden page without the sync noticing, which then reports a dead stream as live (design D14). */
function watchVisibility(): void {
  if (watchingVisibility) return
  watchingVisibility = true
  document.addEventListener('visibilitychange', () => {
    for (const timer of resumeTimers) clearTimeout(timer)
    resumeTimers = []
    if (document.visibilityState === 'hidden') {
      hiddenAt = Date.now()
      returned = undefined
      return
    }
    const held = [...movedWhileHidden]
    movedWhileHidden.clear()
    const tellHeld = () => held.forEach((table) => markerListeners.get(table)?.())
    // A tab loaded in the background never saw a hide.
    if (hiddenAt == null || db == null) return tellHeld()
    const hiddenFor = Date.now() - hiddenAt
    hiddenAt = undefined
    const t = performance.now()
    if (!isStale(hiddenFor)) return tellHeld()
    returned = { at: Date.now(), connectedT: t, hiddenFor, t }
    restartSync()
    staleReturn()
    rereadAfter(RESUME_SHOW_MS)
    rereadAfter(RESUME_STALL_MS)
  })
}

/** Takes the report back while another tab holds the sync, and gives it again once that ends. */
function withholdWhile(syncHeldElsewhere: boolean): void {
  if (!localStoreLoaded() || status?.connected !== false || syncHeldElsewhere === withheld) return
  withheld = syncHeldElsewhere
  if (withheld) {
    withdrawConnectionState()
  } else {
    reported = undefined
    report()
  }
}
