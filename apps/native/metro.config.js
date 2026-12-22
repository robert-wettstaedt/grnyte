import { withStorybook } from '@storybook/react-native/metro/withStorybook'
import { getDefaultConfig } from 'expo/metro-config'
import path from 'node:path'

// Storybook reports usage to its own servers unless told not to.
process.env.STORYBOOK_DISABLE_TELEMETRY ??= 'true'

const config = getDefaultConfig(import.meta.dirname)

// Off unless the flag is set: then Metro swaps every Storybook module for an empty one.
export default withStorybook(config, {
  configPath: path.resolve(import.meta.dirname, '.rnstorybook'),
  enabled: process.env.EXPO_PUBLIC_STORYBOOK_ENABLED === 'true',
  liteMode: true,
})
