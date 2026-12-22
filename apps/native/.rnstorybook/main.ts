import type { StorybookConfig } from '@storybook/react-native'

const main: StorybookConfig = {
  // Two entries so that src/temp/ stays out.
  stories: ['../src/*.stories.tsx', '../src/!(temp)/**/*.stories.tsx'],
}

export default main
