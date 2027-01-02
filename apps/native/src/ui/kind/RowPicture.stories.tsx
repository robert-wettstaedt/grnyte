import type { Meta, StoryObj } from '@storybook/react-native'
import { View } from 'react-native'
import { withMedia } from '../../media/stories.fixture'
import { ROW_TOPO } from '../../topo/drawing/stories.fixture'
import { PICTURE } from './LinkRow'
import { RowPicture } from './RowPicture'

const meta = {
  args: { icon: 'block', loading: false, size: PICTURE, topo: undefined },
  component: RowPicture,
  decorators: [
    (Story) => (
      // It fills the view it stands in.
      <View style={{ height: PICTURE, margin: 16, width: PICTURE }}>
        <Story />
      </View>
    ),
    withMedia,
  ],
} satisfies Meta<typeof RowPicture>
export default meta

type Story = StoryObj<typeof meta>

export const Tile: Story = {}
export const Loading: Story = { args: { loading: true } }
export const Photo: Story = { args: { topo: { view: ROW_TOPO.view } } }
