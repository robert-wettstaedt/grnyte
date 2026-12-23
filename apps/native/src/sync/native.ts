import en from '@grnyte/shared/messages/en'
import { channelFor } from '@grnyte/shared/push/channel'
import { sharedQueueable } from '@grnyte/shared/queue/queueable'
import { PowerSyncDatabase } from '@powersync/react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { BackgroundTaskResult, BackgroundTaskStatus, getStatusAsync, registerTaskAsync } from 'expo-background-task'
import Constants from 'expo-constants'
import { getRandomBytes } from 'expo-crypto'
import { Directory, Paths } from 'expo-file-system'
import {
  AndroidImportance,
  cancelScheduledNotificationAsync,
  dismissAllNotificationsAsync,
  dismissNotificationAsync,
  SchedulableTriggerInputTypes,
  scheduleNotificationAsync,
  setNotificationChannelAsync,
} from 'expo-notifications'
import { AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY, deleteItemAsync, getItemAsync, setItemAsync } from 'expo-secure-store'
import { defineTask } from 'expo-task-manager'
import { AppState, Platform } from 'react-native'
import { pbkdf2Sync } from 'react-native-quick-crypto'
import { createApi } from '../auth/api'
import { createAuth } from '../auth/client'
import { createFlows } from '../auth/flows'
import { guard } from '../auth/guard'
import { sessionStore } from '../auth/session'
import { fill, refusalNotice } from './refusal'
import { createStart } from './start'

/** A folder of its own, so clearing the device is deleting what is in it. */
// Under the documents folder: the file module may write nowhere outside it and the cache.
const folder = () => new Directory(Paths.document, 'sync')
const DATABASES = decodeURI(folder().uri)
  .replace(/^file:\/\//, '')
  .replace(/\/$/, '')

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
      name: en.push_channelUploadsSync,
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
    content: { body: fill(en.queued_reminderBody, { count: queued }), title: en.queued_reminderTitle },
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

/** The proof of work derives its keys natively: in JavaScript one solve takes the better part of a minute. */
export const flows = createFlows({
  api: createApi({
    fetch,
    origin: API_ORIGIN,
    outdated: (minVersion) => events.outdated(minVersion),
    version: VERSION,
  }),
  auth,
  deriveKey: (password, salt, cost, keyLength) => pbkdf2Sync(password, salt, cost, keyLength, 'sha256'),
})

export const app = createStart({
  apiOrigin: API_ORIGIN,
  appState: (listener) => {
    const subscription = AppState.addEventListener('change', (state) => listener(state === 'active'))
    return () => subscription.remove()
  },
  auth,
  database: {
    open: (account, schema) => {
      if (!folder().exists) folder().create()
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
  endpoint: required('EXPO_PUBLIC_POWERSYNC_URL', process.env.EXPO_PUBLIC_POWERSYNC_URL),
  fetch,
  leaving: () => events.leaving(),
  now: Date.now,
  outdated: (minVersion) => events.outdated(minVersion),
  // Without the permission (#1282) both do nothing.
  refused: (db, intent) =>
    notify(async () => {
      const content = await refusalNotice(db, sharedQueueable, intent, AppState.currentState === 'active')
      if (content != null) await scheduleNotificationAsync({ content, trigger: { channelId: await channel() } })
    }),
  remind: (queued) => notify(() => remind(queued)),
  signedOut: (ended) => {
    // What a notification names is the signed-out person's.
    notify(dismissAllNotificationsAsync)
    events.signedOut(ended)
  },
  store,
  version: VERSION,
})

// The auth client renews on a timer only while told the app is in front (its documented React Native setup).
AppState.addEventListener('change', (state) =>
  state === 'active' ? void auth.startAutoRefresh() : void auth.stopAutoRefresh(),
)

// Defined when the module loads, which `index.ts` does before the router: Android runs it with no screen mounted.
defineTask(SEND_TASK, async () => {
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
