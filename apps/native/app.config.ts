import type { ExpoConfig } from 'expo/config'

const config: ExpoConfig = {
  android: {
    // No device backup: the account's database must not come back after a sign-out.
    allowBackup: false,
    package: 'rocks.grnyte.dev',
  },
  experiments: { reactCompiler: true },
  // The signing team comes from the environment, never from this file.
  ios: { appleTeamId: process.env.APPLE_TEAM_ID, bundleIdentifier: 'rocks.grnyte.dev' },
  name: 'grnyte dev',
  plugins: ['expo-router'],
  scheme: 'rocks.grnyte.dev',
  slug: 'grnyte-native',
  version: '0.1.0',
}

export default config
