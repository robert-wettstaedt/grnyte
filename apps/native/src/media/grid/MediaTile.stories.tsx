import type { Meta, StoryObj } from '@storybook/react-native'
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
