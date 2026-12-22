import { ANDROID_DATABASE_PATH, IOS_LIBRARY_PATH } from '@op-engineering/op-sqlite'
import { PowerSyncDatabase } from '@powersync/react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import Constants from 'expo-constants'
import { getRandomBytes } from 'expo-crypto'
import { Directory } from 'expo-file-system'
import { deleteItemAsync, getItemAsync, setItemAsync } from 'expo-secure-store'
import { AppState, Platform } from 'react-native'
import { createAuth } from '../auth/client'
import { sessionStore } from '../auth/session'
import { createStart } from './start'

// The device edges of the start: the one module here no Node test loads.

/** A folder of its own, so clearing the device is deleting what is in it. */
const DATABASES = `${Platform.OS === 'ios' ? IOS_LIBRARY_PATH : ANDROID_DATABASE_PATH}/sync`
const folder = () => new Directory(`file://${DATABASES}`)

export const VERSION = Constants.expoConfig?.version ?? '0.0.0'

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
  key: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '',
  storage: store,
  url: process.env.EXPO_PUBLIC_SUPABASE_URL ?? '',
})

export const app = createStart({
  apiOrigin: process.env.EXPO_PUBLIC_API_ORIGIN ?? '',
  appState: (listener) => {
    const subscription = AppState.addEventListener('change', (state) => listener(state === 'active'))
    return () => subscription.remove()
  },
  auth,
  database: {
    open: (account, schema) => {
      if (!folder().exists) folder().create()
      marks.connect = performance.now()
      return new PowerSyncDatabase({ database: { dbFilename: `${account}.sqlite`, dbLocation: DATABASES }, schema })
    },
    remove: async () => {
      if (folder().exists)
        folder()
          .list()
          .forEach((entry) => entry.delete())
    },
  },
  endpoint: process.env.EXPO_PUBLIC_POWERSYNC_URL ?? '',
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
