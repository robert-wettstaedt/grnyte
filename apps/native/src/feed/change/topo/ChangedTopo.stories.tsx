import type { Meta, StoryObj } from '@storybook/react-native'
import { View } from 'react-native'
import { withMedia, withMediaOffline } from '../../../media/stories.fixture'
import { EDITED } from '../../../topo/drawing/stories.fixture'
import { ChangedTopo } from './ChangedTopo'

const PHOTO = { height: 3000, path: '/topo.jpg', width: 4000 }
const lines = EDITED.map((line) => ({ ...line, band: undefined, ghost: line.ghost ?? false }))

const meta = {
  args: { lines, photo: PHOTO },
  component: ChangedTopo,
  decorators: [
    (Story) => (
      <View style={{ padding: 16 }}>
        <Story />
      </View>
    ),
    withMedia,
  ],
} satisfies Meta<typeof ChangedTopo>
export default meta
type Story = StoryObj<typeof meta>

export const Redrawn: Story = {}
export const Upright: Story = { args: { photo: { ...PHOTO, height: 4000, width: 3000 } } }
export const AllErased: Story = { args: { lines: lines.filter(({ ghost }) => ghost) } }
export const PhotoOnly: Story = { args: { lines: [] } }
export const PhotoMissing: Story = { args: { photo: { ...PHOTO, path: '/fail.jpg' } } }
export const Offline: Story = { args: { photo: { ...PHOTO, path: '/fail.jpg' } }, decorators: [withMediaOffline] }
