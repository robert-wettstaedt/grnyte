import { channelFor } from '@grnyte/shared/push/channel'
import { nativeQueueable } from '@grnyte/shared/queue/queueable'
import { PowerSyncDatabase } from '@powersync/react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { requireNativeModule } from 'expo'
import { BackgroundTaskResult, BackgroundTaskStatus, getStatusAsync, registerTaskAsync } from 'expo-background-task'
import Constants from 'expo-constants'
import { getRandomBytes, randomUUID } from 'expo-crypto'
import { Directory, Paths } from 'expo-file-system'
import { Image } from 'expo-image'
import { addNetworkStateListener, getNetworkStateAsync, type NetworkState } from 'expo-network'
import {
  addPushTokenListener,
  AndroidImportance,
  cancelScheduledNotificationAsync,
  dismissAllNotificationsAsync,
  dismissNotificationAsync,
  getDevicePushTokenAsync,
  getPermissionsAsync,
  requestPermissionsAsync,
  SchedulableTriggerInputTypes,
  scheduleNotificationAsync,
  setBadgeCountAsync,
  setNotificationChannelAsync,
} from 'expo-notifications'
import { AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY, deleteItemAsync, getItemAsync, setItemAsync } from 'expo-secure-store'
import { defineTask } from 'expo-task-manager'
import { AppState, Platform } from 'react-native'
import { pbkdf2Sync } from 'react-native-quick-crypto'
import { createApi } from '../auth/api'
import { createAuth, forgetFailedRenewal } from '../auth/client'
import { createFlows } from '../auth/flows'
import { guard } from '../auth/guard'
import { sessionStore } from '../auth/session'
import { createOlderEvents } from '../feed/data/older/read'
import { followSystem } from '../i18n/locale'
import { m } from '../paraglide/messages'
import { getLocale } from '../paraglide/runtime'
import { createContributions } from '../profile/numbers/contributions'
import { createPush, type PushDeps } from '../push/push'
import { network } from './read/offline'
import { refusalNotice } from './refusal'
import { createStart } from './start'

/** A folder of its own, so clearing the device is deleting what is in it. */
// Under the documents folder: the file module may write nowhere outside it and the cache.
const folder = () => new Directory(Paths.document, 'sync')
const DATABASES = decodeURI(folder().uri)
  .replace(/^file:\/\//, '')
  .replace(/\/$/, '')

/** Device and iCloud backups on iOS take the documents folder; Android's are off in `app.config.ts`. */
const backup = Platform.OS === 'ios' ? requireNativeModule<{ exclude: (uri: string) => void }>('Backup') : undefined

/** On Android the HTTP client puts new requests on connections a network change has killed; iOS opens new ones. */
const connections = Platform.OS === 'android' ? requireNativeModule<{ close: () => void }>('Connections') : undefined

export const VERSION = Constants.expoConfig?.version ?? '0.0.0'

/** A build made without one of its addresses fails at start, by name, instead of looking offline. */
const required = (name: string, value: string | undefined) => {
  if (!value) throw new Error(`${name} is not set in this build`)
  return value
}

export const store = sessionStore({
  keys: {
    getItem: getItemAsync,
    removeItem: deleteItemAsync,
    // A background run on a locked iPhone reads the key; the default is readable only while unlocked.
    setItem: (name, value) => setItemAsync(name, value, { keychainAccessible: AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY }),
  },
  randomBytes: getRandomBytes,
  values: AsyncStorage,
})

/** Set by the root layout; the start is created before any component mounts. */
export const events = {
  leaving: () => {},
  outdated: (_minVersion: string | undefined) => {},
  signedOut: (_ended: boolean) => {},
}

/** `connect` in `performance.now()` time, for the first sync's measure. */
export const marks: { connect?: number } = {}

export const auth = createAuth({
  fetch,
  key: required('EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY', process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY),
  storage: store,
  url: required('EXPO_PUBLIC_SUPABASE_URL', process.env.EXPO_PUBLIC_SUPABASE_URL),
})

const CHANNEL = channelFor('uploads')
/** One identifier: a newer reminder replaces the pending one. */
const REMINDER = 'unsent-writes'
/** A day; a build for the device check sets a shorter one. */
const REMINDER_S = Number(process.env.EXPO_PUBLIC_REMINDER_SECONDS) || 86_400
const SEND_TASK = 'send-queued-writes'

/** The channel exists before its first notification; #1283 creates them all at start. */
async function channel() {
  if (Platform.OS === 'android') {
    await setNotificationChannelAsync(CHANNEL, {
      importance: AndroidImportance.DEFAULT,
      name: m.push_channelUploadsSync(),
    })
  }
  return CHANNEL
}

/** Tries every file of the sync folder but those starting with `keep`; answers the last failure. */
function deleteFiles(keep?: string): unknown {
  let failed: unknown
  for (const entry of folder()
    .list()
    .filter((file) => keep == null || !file.name.startsWith(keep))) {
    try {
      entry.delete()
    } catch (error) {
      failed = error
    }
  }
  return failed
}

/** The one reminder of unsent changes: due a day after the app was last left with some, gone once none is queued. */
async function remind(queued: number) {
  if (queued === 0) {
    await cancelScheduledNotificationAsync(REMINDER)
    return dismissNotificationAsync(REMINDER)
  }
  await scheduleNotificationAsync({
    content: { body: m.queued_reminderBody({ count: queued }), title: m.queued_reminderTitle() },
    identifier: REMINDER,
    trigger: { channelId: await channel(), seconds: REMINDER_S, type: SchedulableTriggerInputTypes.TIME_INTERVAL },
  })
}

/** The notifications still being raised or withdrawn, one after another: a cancel must not overtake its schedule. */
let notifying = Promise.resolve()
const notify = (work: () => Promise<unknown>) =>
  void (notifying = notifying.then(work).then(
    () => undefined,
    () => undefined,
  ))

export const API_ORIGIN = required('EXPO_PUBLIC_API_ORIGIN', process.env.EXPO_PUBLIC_API_ORIGIN)

const api = createApi({
  fetch,
  language: getLocale,
  origin: API_ORIGIN,
  outdated: (minVersion) => events.outdated(minVersion),
  version: VERSION,
})

/** A local build may have none, and its videos no picture. `app.config.ts` refuses a release without it. */
export const STREAM_HOST = process.env.EXPO_PUBLIC_BUNNY_STREAM_HOSTNAME ?? ''

/** The proof of work derives its keys natively: in JavaScript one solve takes the better part of a minute. */
export const flows = createFlows({
  api,
  auth,
  deriveKey: (password, salt, cost, keyLength) => pbkdf2Sync(password, salt, cost, keyLength, 'sha256'),
})

const { android, extra, ios } = Constants.expoConfig ?? {}

const session = async () => (await auth.getSession()).data.session?.access_token

export const contributionCount = createContributions({ api, session })

export const olderEvents = createOlderEvents({ api, session })

export const push = createPush({
  api,
  build: {
    apnsEnvironment: required('extra.apnsEnvironment', extra?.apnsEnvironment) as PushDeps['build']['apnsEnvironment'],
    appId: required('the app ID', Platform.OS === 'ios' ? ios?.bundleIdentifier : android?.package),
    platform: Platform.OS === 'ios' ? 'ios' : 'android',
    version: VERSION,
  },
  permission: getPermissionsAsync,
  request: () => requestPermissionsAsync(),
  session,
  storage: AsyncStorage,
  token: async () => String((await getDevicePushTokenAsync()).data),
  uuid: randomUUID,
})
addPushTokenListener((token) => void push.rotated(String(token.data)))
// A stored session is a new one to the server, which dropped the registration with the old. Not awaited: the client awaits its subscribers.
auth.onAuthStateChange((event) => {
  if (event === 'SIGNED_IN') void push.renewed()
})
// What an offline sign-out still owes.
void push.flush()

export const app = createStart({
  apiOrigin: API_ORIGIN,
  appState: (listener) => {
    const subscription = AppState.addEventListener('change', (state) => listener(state === 'active'))
    return () => subscription.remove()
  },
  auth,
  // Android answers `false` and clears nothing with no activity: the next start, still signed out, wipes again.
  clearImages: async () => void (await Promise.all([Image.clearDiskCache(), Image.clearMemoryCache()])),
  database: {
    open: (account, schema) => {
      if (!folder().exists) folder().create()
      backup?.exclude(folder().uri)
      // A file an earlier sign-out could not delete goes now; one still held open waits for the next open.
      deleteFiles(`${account}.sqlite`)
      marks.connect = performance.now()
      return new PowerSyncDatabase({ database: { dbFilename: `${account}.sqlite`, dbLocation: DATABASES }, schema })
    },
    remove: async () => {
      const failed = folder().exists ? deleteFiles() : undefined
      if (failed != null) throw failed
    },
  },
  dropConnections: () => connections?.close(),
  endpoint: required('EXPO_PUBLIC_POWERSYNC_URL', process.env.EXPO_PUBLIC_POWERSYNC_URL),
  fetch,
  forgetFailedRenewal: () => forgetFailedRenewal(auth),
  language: getLocale,
  leaving: () => events.leaving(),
  network: (listener) => {
    const tell = ({ isConnected, isInternetReachable, type }: NetworkState) => {
      // First: the reconnect it may start renders every reader of it.
      network.reachable = isInternetReachable !== false
      listener(`${type} ${isConnected} ${isInternetReachable}`, network.reachable)
    }
    addNetworkStateListener(tell)
    // Android can tell the first state before JavaScript listens.
    void getNetworkStateAsync().then(tell, () => undefined)
  },
  now: Date.now,
  outdated: (minVersion) => events.outdated(minVersion),
  // Without the notification permission both do nothing.
  refused: (db, intent) =>
    notify(async () => {
      const content = await refusalNotice(db, nativeQueueable, intent, AppState.currentState === 'active')
      if (content != null) await scheduleNotificationAsync({ content, trigger: { channelId: await channel() } })
    }),
  remind: (queued) => notify(() => remind(queued)),
  signedOut: (ended) => {
    // What a notification names is the signed-out person's.
    notify(dismissAllNotificationsAsync)
    void push.leave()
    notify(() => setBadgeCountAsync(0))
    events.signedOut(ended)
  },
  store,
  version: VERSION,
})

// The auth client renews on a timer only while told the app is in front (its documented React Native setup).
AppState.addEventListener('change', (state) => {
  if (state !== 'active') return void auth.stopAutoRefresh()
  void auth.startAutoRefresh()
  // The permission may have changed in the system's settings meanwhile.
  void push.sync()
})

// Defined when the module loads, which `index.ts` does before the router: Android runs it with no screen mounted.
defineTask(SEND_TASK, async () => {
  // No layout follows the system's language here, and a refusal is worded in it.
  followSystem()
  const next = await guard(store)
  if (next.show === 'app') await app.background(next.account)
  // The system may suspend the app once this returns.
  await notifying
  return BackgroundTaskResult.Success
})
// The shortest interval Android takes, in minutes; both systems decide when it really runs.
// Not where the system grants no background runs (an iOS simulator): registering there only warns.
void getStatusAsync()
  .then((status) =>
    status === BackgroundTaskStatus.Restricted ? undefined : registerTaskAsync(SEND_TASK, { minimumInterval: 15 }),
  )
  .catch(() => undefined)
