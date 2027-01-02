import type { Meta, StoryObj } from '@storybook/react-native'
import { View } from 'react-native'
import { Repeat } from './Repeat'

const meta = {
  args: { onPress: () => undefined, shown: true },
  component: Repeat,
  decorators: [
    (Story) => (
      <View style={{ backgroundColor: '#567', height: 240 }}>
        <Story />
      </View>
    ),
  ],
} satisfies Meta<typeof Repeat>
export default meta

type Story = StoryObj<typeof meta>

export const Shown: Story = {}
export const Hidden: Story = { args: { shown: false } }
