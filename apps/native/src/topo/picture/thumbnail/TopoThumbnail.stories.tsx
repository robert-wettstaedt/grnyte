import { convertPathToPoints } from '@grnyte/shared/topo/path'
import type { Meta, StoryObj } from '@storybook/react-native'
import { View } from 'react-native'
import { Icon } from '../../../icons/Icon'
import { withMedia } from '../../../media/stories.fixture'
import { TopoThumbnail } from './TopoThumbnail'

const WIDE = { height: 3000, path: '/topo.jpg', width: 4000 }
const UPRIGHT = { ...WIDE, height: 4000, width: 3000 }
const line = (path: string) => ({
  gradeFk: 14,
  id: 1,
  points: convertPathToPoints(path),
  topType: 'topout' as const,
})

const meta = {
  args: {
    line: line('M0.4,0.7 L0.45,0.5 L0.6,0.3 Z'),
    missing: <Icon color="#808080" name="route" size={48} />,
    size: 48,
    topo: WIDE,
  },
  component: TopoThumbnail,
  decorators: [
    (Story) => (
      <View style={{ padding: 16 }}>
        <Story />
      </View>
    ),
    withMedia,
  ],
} satisfies Meta<typeof TopoThumbnail>
export default meta

type Story = StoryObj<typeof meta>

export const Line: Story = {}
export const LineAtTheEdge: Story = { args: { line: line('M0.03,0.9 L0.05,0.6 Z') } }
/** Longer than the photo is wide: its ends are cut off. */
export const LongLine: Story = { args: { line: line('M0.4,0.98 L0.5,0.5 L0.6,0.05 Z'), topo: UPRIGHT } }
export const TwoHolds: Story = { args: { line: line('M0.4,0.7 L0.5,0.5 L0.6,0.3 Z M0.5,0.72') } }
export const Block: Story = { args: { line: undefined } }
export const NoStoredSize: Story = { args: { topo: { ...WIDE, height: undefined, width: undefined } } }
/** Old points in pixels: without the stored size nobody knows where they lie. */
export const LineWithoutPlace: Story = {
  args: { line: line('M400,1800 L500,900 Z'), topo: { ...WIDE, height: undefined, width: undefined } },
}
export const PhotoMissing: Story = { args: { topo: { ...WIDE, path: '/fail.jpg' } } }
