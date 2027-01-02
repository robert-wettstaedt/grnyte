import { insertSpots } from '@grnyte/shared/topo/editor/marks'
import type { Meta, StoryObj } from '@storybook/react-native'
import { View } from 'react-native'
import Svg from 'react-native-svg'
import { drawingOf } from '../../drawing/draw'
import { LINES } from '../../drawing/stories.fixture'
import { Handles } from './Handles'

const BOX = { height: 360, width: 360 }
const { points } = LINES[1]

const meta = {
  args: {
    aiming: undefined,
    drawing: drawingOf([], { height: 3000, width: 3000 }, BOX),
    points,
    selected: undefined,
    shared: [],
    spots: insertSpots(points),
  },
  component: Handles,
  decorators: [
    (Story) => (
      <View style={{ ...BOX, backgroundColor: '#666' }}>
        <Svg height={BOX.height} viewBox="0 0 3000 3000" width={BOX.width}>
          <Story />
        </Svg>
      </View>
    ),
  ],
} satisfies Meta<typeof Handles>
export default meta

type Story = StoryObj<typeof meta>

export const Points: Story = {}
export const PointSelected: Story = { args: { selected: points[1].id } }
/** A start that another line has too. */
export const SharedHold: Story = { args: { shared: [points[0]] } }
/** A kind is on and the finger is near another line's hold. */
export const Snapping: Story = {
  args: {
    aiming: {
      adds: true,
      finger: { x: 0, y: 0 },
      focus: { x: 0.6, y: 0.8 },
      ring: { x: 0.6, y: 0.8 },
      scale: 1,
    },
    spots: [],
  },
}
