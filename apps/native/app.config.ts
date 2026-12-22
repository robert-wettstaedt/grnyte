import type { ExpoConfig } from 'expo/config'

const config: ExpoConfig = {
  android: {
    // No device backup: the account's database must not come back after a sign-out.
    allowBackup: false,
    package: 'rocks.grnyte.dev',
  },
  ios: { bundleIdentifier: 'rocks.grnyte.dev' },
  name: 'grnyte dev',
  plugins: ['expo-router'],
  scheme: 'rocks.grnyte.dev',
  slug: 'grnyte-native',
  version: '0.1.0',
}

export default config
