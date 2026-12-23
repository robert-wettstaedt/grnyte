import type { Meta, StoryObj } from '@storybook/react-native'
import { View } from 'react-native'
import { m } from '../../paraglide/messages'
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
export const WithText: Story = { render: (args) => <TileNotice {...args} text={m.media_preparing()} /> }
