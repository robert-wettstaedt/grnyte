import type { Meta, StoryObj } from '@storybook/react-native'
import { View } from 'react-native'
import { Waiting } from './Waiting'

const meta = {
  component: Waiting,
  decorators: [
    (Story) => (
      <View style={{ backgroundColor: '#000', height: 240 }}>
        <Story />
      </View>
    ),
  ],
} satisfies Meta<typeof Waiting>
export default meta

type Story = StoryObj<typeof meta>

export const AfterAMoment: Story = {}
