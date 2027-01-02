import type { Meta, StoryObj } from '@storybook/react-native'
import { useVideoPlayer } from 'expo-video'
import { STREAM, withStream } from './stories.fixture'
import { VideoFrame } from './VideoFrame'

const meta = {
  component: VideoFrame,
  decorators: [withStream],
} satisfies Meta<typeof VideoFrame>
export default meta

type Story = StoryObj<typeof meta>

function Played({ paused }: { paused: boolean }) {
  const player = useVideoPlayer(STREAM, (created) => {
    created.muted = true
    if (!paused) created.play()
  })
  return <VideoFrame player={player} />
}

// shortcut: the args' player is never used, the story makes a live one.
const args = { player: undefined as never }
export const Playing: Story = { args, render: () => <Played paused={false} /> }
/** Before the first frame it shows nothing, so that a poster underneath stays. */
export const NotStarted: Story = { args, render: () => <Played paused /> }
