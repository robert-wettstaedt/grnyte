import { withStorybook } from '@storybook/react-native/metro/withStorybook'
import { getDefaultConfig } from 'expo/metro-config'
import path from 'node:path'

// Storybook reports usage to its own servers unless told not to.
process.env.STORYBOOK_DISABLE_TELEMETRY ??= 'true'

const config = getDefaultConfig(import.meta.dirname)
const storybook = path.resolve(import.meta.dirname, 'node_modules/@storybook/react-native/package.json')

// npm installs Storybook's theme package once per Storybook package. Two copies are two theme contexts, and the
// controls panel then throws on a story with a control, so every import resolves from one place.
config.resolver.resolveRequest = (context, name, platform) =>
  context.resolveRequest(
    name === '@storybook/react-native-theming' ? { ...context, originModulePath: storybook } : context,
    name,
    platform,
  )

// Off unless the flag is set: then Metro swaps every Storybook module for an empty one.
export default withStorybook(config, {
  configPath: path.resolve(import.meta.dirname, '.rnstorybook'),
  enabled: process.env.EXPO_PUBLIC_STORYBOOK_ENABLED === 'true',
  liteMode: true,
})
