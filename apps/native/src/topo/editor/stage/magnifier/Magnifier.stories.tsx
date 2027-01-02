import type { Meta, StoryObj } from '@storybook/react-native'
import { View } from 'react-native'
import { withMedia } from '../../../../media/stories.fixture'
import { Magnifier } from './Magnifier'

const ROOM = { height: 300, width: 360 }

const meta = {
  args: {
    at: { finger: { x: 0, y: 80 }, focus: { x: 0.5, y: 0.5 }, scale: 1 },
    drawn: { height: 300, width: 300 },
    path: '/topo.jpg',
    room: ROOM,
  },
  component: Magnifier,
  decorators: [
    withMedia,
    (Story) => (
      <View style={{ ...ROOM, backgroundColor: '#444' }}>
        <Story />
      </View>
    ),
  ],
} satisfies Meta<typeof Magnifier>
export default meta

type Story = StoryObj<typeof meta>

export const AboveTheFinger: Story = {}
export const BelowNearTheTop: Story = {
  args: { at: { finger: { x: -170, y: -120 }, focus: { x: 0, y: 0 }, scale: 1 } },
}
export const Enlarged: Story = { args: { at: { finger: { x: 170, y: 80 }, focus: { x: 0.5, y: 0.5 }, scale: 3 } } }
