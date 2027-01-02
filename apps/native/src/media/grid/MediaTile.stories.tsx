import type { Meta, StoryObj } from '@storybook/react-native'
import { View } from 'react-native'
import { aFile, withMedia, withMediaOffline } from '../stories.fixture'
import { MediaTile } from './MediaTile'

const meta = {
  args: { file: aFile(), height: 160, onPress: () => {} },
  component: MediaTile,
  decorators: [withMedia],
} satisfies Meta<typeof MediaTile>
export default meta

type Story = StoryObj<typeof meta>
const video = { aspect: undefined, path: '' }

export const Photo: Story = {}
export const TallPhotoOfAnAscent: Story = { args: { file: aFile({ aspect: 3 / 4, ofAscent: true }) } }
export const NoStoredSize: Story = { args: { file: aFile({ aspect: undefined }) } }
export const Failed: Story = { args: { file: aFile({ path: '/fail.jpg' }) } }
export const FailedOffline: Story = {
  args: { file: aFile({ path: '/fail.jpg' }) },
  decorators: [withMediaOffline],
}
export const Video: Story = { args: { file: aFile({ ...video, guid: 'v' }) } }
export const VideoWithoutPicture: Story = { args: { file: aFile({ ...video, guid: 'fail' }) } }
export const VideoPreparing: Story = { args: { file: aFile({ ...video, guid: 'p', readiness: 'pending' }) } }
export const VideoUnavailable: Story = { args: { file: aFile({ ...video, guid: 'u', readiness: 'failed' }) } }
export const CompactPreparing: Story = {
  args: { compact: true, file: aFile({ ...video, guid: 'p', readiness: 'pending' }), height: 104 },
}
/** In a view that gives it its size, as in a card of the feed. */
export const Filling: Story = {
  args: { file: aFile({ aspect: 3 / 4 }), fill: true, height: 200, square: true },
  decorators: [
    (Story) => (
      <View style={{ height: 200, width: 300 }}>
        <Story />
      </View>
    ),
  ],
}
export const FillingLoading: Story = { ...Filling, args: { ...Filling.args, file: aFile({ path: '/wait.jpg' }) } }
export const FillingFailed: Story = { ...Filling, args: { ...Filling.args, file: aFile({ path: '/fail.jpg' }) } }
export const FillingVideo: Story = { ...Filling, args: { ...Filling.args, file: aFile({ ...video, guid: 'v' }) } }
export const FillingVideoPreparing: Story = {
  ...Filling,
  args: { ...Filling.args, file: aFile({ ...video, guid: 'p', readiness: 'pending' }) },
}
export const FillingVideoUnavailable: Story = {
  ...Filling,
  args: { ...Filling.args, file: aFile({ ...video, guid: 'u', readiness: 'failed' }) },
}
export const Square: Story = { args: { square: true } }
