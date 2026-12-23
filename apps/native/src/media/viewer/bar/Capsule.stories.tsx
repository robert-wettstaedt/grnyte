import type { Meta, StoryObj } from '@storybook/react-native'
import { Text, View } from 'react-native'
import { Capsule } from './Capsule'

const meta = {
  args: { children: <Text style={{ color: '#fff' }}>Text over a photo</Text>, shown: true },
  component: Capsule,
  decorators: [
    (Story) => (
      <View style={{ backgroundColor: '#000', height: 240 }}>
        <Story />
      </View>
    ),
  ],
} satisfies Meta<typeof Capsule>
export default meta

type Story = StoryObj<typeof meta>

export const OverDark: Story = {}
