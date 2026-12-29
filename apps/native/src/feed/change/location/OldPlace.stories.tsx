import type { Meta, StoryObj } from '@storybook/react-native'
import { View } from 'react-native'
import { OldPlace } from './OldPlace'

const meta = {
  args: { at: { x: 60, y: 60 }, kind: 'block' },
  component: OldPlace,
  decorators: [
    (Story) => (
      <View style={{ height: 120 }}>
        <Story />
      </View>
    ),
  ],
} satisfies Meta<typeof OldPlace>
export default meta
type Story = StoryObj<typeof meta>

export const Block: Story = {}
export const Parking: Story = { args: { kind: 'parking' } }
export const Moved: Story = { args: { now: { x: 200, y: 80 } } }
