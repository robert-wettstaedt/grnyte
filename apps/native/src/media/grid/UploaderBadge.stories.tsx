import type { Meta, StoryObj } from '@storybook/react-native'
import { View } from 'react-native'
import { UploaderBadge } from './UploaderBadge'

const meta = {
  args: { name: 'ada lovelace' },
  component: UploaderBadge,
  decorators: [
    (Story) => (
      <View style={{ height: 40 }}>
        <Story />
      </View>
    ),
  ],
} satisfies Meta<typeof UploaderBadge>
export default meta

type Story = StoryObj<typeof meta>

export const Initials: Story = {}
