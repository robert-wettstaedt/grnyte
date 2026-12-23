import type { Meta, StoryObj } from '@storybook/react-native'
import { FILES, withMedia, withMediaOffline } from '../stories.fixture'
import { MediaViewer } from './MediaViewer'

const meta = {
  args: { files: FILES, onClose: () => {}, start: 'photo' },
  component: MediaViewer,
  decorators: [withMedia],
} satisfies Meta<typeof MediaViewer>
export default meta

type Story = StoryObj<typeof meta>

export const Photo: Story = {}
export const VideoWithSource: Story = { args: { start: 'video' } }
export const NoFile: Story = { args: { files: [] } }
export const Offline: Story = { args: { start: 'fail' }, decorators: [withMediaOffline] }
