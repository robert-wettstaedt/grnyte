import { PowerSyncDatabase } from '@powersync/react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import Constants from 'expo-constants'
import { getRandomBytes } from 'expo-crypto'
import { Directory, Paths } from 'expo-file-system'
import { deleteItemAsync, getItemAsync, setItemAsync } from 'expo-secure-store'
import { AppState } from 'react-native'
import { createAuth } from '../auth/client'
import { sessionStore } from '../auth/session'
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
  keys: { getItem: getItemAsync, removeItem: deleteItemAsync, setItem: setItemAsync },
  randomBytes: getRandomBytes,
  values: AsyncStorage,
})

/** Set by the root layout; the start is created before any component mounts. */
export const events = {
  outdated: (_minVersion: string | undefined) => {},
  signedOut: () => {},
}

/** `connect` in `performance.now()` time, for the first sync's measure. */
export const marks: { connect?: number } = {}

export const auth = createAuth({
  fetch,
  key: required('EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY', process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY),
  storage: store,
  url: required('EXPO_PUBLIC_SUPABASE_URL', process.env.EXPO_PUBLIC_SUPABASE_URL),
})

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

export const app = createStart({
  apiOrigin: required('EXPO_PUBLIC_API_ORIGIN', process.env.EXPO_PUBLIC_API_ORIGIN),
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
  now: Date.now,
  outdated: (minVersion) => events.outdated(minVersion),
  signedOut: () => events.signedOut(),
  store,
  version: VERSION,
})

// The auth client renews on a timer only while told the app is in front (its documented React Native setup).
AppState.addEventListener('change', (state) =>
  state === 'active' ? void auth.startAutoRefresh() : void auth.stopAutoRefresh(),
)
