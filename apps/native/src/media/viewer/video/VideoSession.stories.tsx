import type { Meta, StoryObj } from '@storybook/react-native'
import { createControls } from '../controls/controls'
import { withStream } from './stories.fixture'
import { VideoSession } from './VideoSession'

const meta = {
  args: {
    controls: createControls(() => undefined),
    guid: 'v',
    id: 'video',
    shown: true,
    tell: () => undefined,
  },
  component: VideoSession,
  decorators: [withStream],
} satisfies Meta<typeof VideoSession>
export default meta

type Story = StoryObj<typeof meta>

/** The sound plays; the picture is the page's, so none shows here. */
export const Playing: Story = {}
export const Hidden: Story = { args: { shown: false } }
/** It draws nothing: the page shows the notice. */
export const Failed: Story = { args: { guid: 'fail' } }
