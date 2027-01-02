import type { Meta, StoryObj } from '@storybook/react-native'
import { View } from 'react-native'
import { Circle } from 'react-native-svg'
import { MediaImage } from '../../media/image/MediaImage'
import { LOADED, withMedia } from '../../media/stories.fixture'
import { drawingOf } from './draw'
import { EDITED, LINES } from './stories.fixture'
import { TopoDrawing } from './TopoDrawing'

const BOX = { height: 300, width: 360 }
const SPACE = { height: 3000, width: 4000 }
const photo = (
  <MediaImage fit="cover" source={LOADED} style={{ height: 270, left: 0, position: 'absolute', top: 15, width: 360 }} />
)

const meta = {
  args: { box: BOX, children: photo, drawing: drawingOf(LINES, SPACE, BOX) },
  component: TopoDrawing,
  decorators: [
    withMedia,
    (Story) => (
      <View style={{ backgroundColor: '#000' }}>
        <Story />
      </View>
    ),
  ],
} satisfies Meta<typeof TopoDrawing>
export default meta

type Story = StoryObj<typeof meta>

export const Lines: Story = {}
export const Marked: Story = { args: { drawing: drawingOf(LINES, SPACE, BOX), marked: 2 } }
/** Shared with line 1: the hold stays with it. */
export const MarkedSharedHold: Story = { args: { drawing: drawingOf(LINES, SPACE, BOX), marked: 1 } }
export const OneLine: Story = { args: { drawing: drawingOf(LINES.slice(4), SPACE, BOX) } }
/** Dashed where a line was before an edit. */
export const Edited: Story = { args: { drawing: drawingOf(EDITED, SPACE, BOX) } }
/** Above the lines, a point of the marked one. */
export const Over: Story = {
  args: {
    drawing: drawingOf(LINES, SPACE, BOX),
    marked: 2,
    over: <Circle cx={1200} cy={1650} fill="#fff" r={80} />,
  },
}
export const Small: Story = {
  args: {
    box: { height: 90, width: 120 },
    children: null,
    drawing: drawingOf(LINES, SPACE, { height: 90, width: 120 }),
  },
}
export const PhotoMissing: Story = { args: { children: null } }
export const ShapeUnknown: Story = { args: { drawing: undefined } }
