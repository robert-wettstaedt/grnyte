import type { Meta, StoryObj } from '@storybook/react-native'
import { View } from 'react-native'
import { useTheme } from '../../theme/useTheme'
import { WaitingIndicator } from './WaitingIndicator'

const meta = {
  args: { slow: false, visible: true },
  component: WaitingIndicator,
  decorators: [
    (Story) => (
      <View style={{ backgroundColor: useTheme().background, flex: 1, justifyContent: 'center', padding: 24 }}>
        <Story />
      </View>
    ),
  ],
} satisfies Meta<typeof WaitingIndicator>
export default meta
type Story = StoryObj<typeof meta>

export const Visible: Story = {}
export const Hidden: Story = { args: { visible: false } }
export const Slow: Story = { args: { slow: true } }
