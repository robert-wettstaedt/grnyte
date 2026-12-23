import type { Meta, StoryObj } from '@storybook/react-native'
import { Text, View } from 'react-native'
import { withMedia } from '../stories.fixture'
import { VideoPoster } from './VideoPoster'

const meta = {
  args: { fit: 'cover', guid: 'v', missing: <Text>No picture yet</Text>, onAspect: () => {}, preview: true },
  component: VideoPoster,
  decorators: [
    withMedia,
    (Story) => (
      <View style={{ height: 200 }}>
        <Story />
      </View>
    ),
  ],
} satisfies Meta<typeof VideoPoster>
export default meta

type Story = StoryObj<typeof meta>

export const Loaded: Story = {}
export const NoPicture: Story = { args: { guid: 'fail' } }
