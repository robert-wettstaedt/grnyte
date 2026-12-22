import type { Meta, StoryObj } from '@storybook/react-native'
import { AppTheme } from './AppTheme'
import { ThemedText } from './ThemedText'

const meta = {
  args: { children: <ThemedText>Fontainebleau</ThemedText> },
  component: AppTheme,
} satisfies Meta<typeof AppTheme>
export default meta

export const Default: StoryObj<typeof meta> = {}
