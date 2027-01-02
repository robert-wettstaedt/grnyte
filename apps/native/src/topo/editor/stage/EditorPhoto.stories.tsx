import type { Meta, StoryObj } from '@storybook/react-native'
import { View } from 'react-native'
import { nothing } from '../../../auth/story.harness'
import { withMedia, withMediaOffline } from '../../../media/stories.fixture'
import { EditorPhoto } from './EditorPhoto'

const BOX = { height: 400, width: 360 }

const meta = {
  args: {
    aspect: 1,
    box: BOX,
    onArrived: nothing,
    onAspect: nothing,
    original: false,
    path: '/topo.jpg',
    pixels: undefined,
  },
  component: EditorPhoto,
  decorators: [
    (Story) => (
      <View style={{ ...BOX, backgroundColor: '#000' }}>
        <Story />
      </View>
    ),
    withMedia,
  ],
} satisfies Meta<typeof EditorPhoto>
export default meta

type Story = StoryObj<typeof meta>

export const Arrived: Story = {}
export const Loading: Story = { args: { aspect: undefined, path: undefined } }
export const Missing: Story = { args: { path: '/fail.jpg' } }
export const Offline: Story = { args: { path: '/fail.jpg' }, decorators: [withMediaOffline] }
