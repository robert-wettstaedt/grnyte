import en from '@grnyte/shared/messages/en'
import type { Meta, StoryObj } from '@storybook/react-native'
import { View } from 'react-native'
import { TileNotice } from './TileNotice'

const meta = {
  args: { icon: 'hourglass' },
  component: TileNotice,
  decorators: [
    (Story) => (
      <View style={{ height: 120, width: 120 }}>
        <Story />
      </View>
    ),
  ],
} satisfies Meta<typeof TileNotice>
export default meta

type Story = StoryObj<typeof meta>

export const Icon: Story = {}
export const WithText: Story = { args: { text: en.media_preparing } }
