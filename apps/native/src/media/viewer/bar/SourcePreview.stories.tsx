import type { Meta, StoryObj } from '@storybook/react-native'
import { View } from 'react-native'
import { SourcePreview } from './SourcePreview'

const meta = {
  args: { host: 'video.example', shown: true, url: 'https://video.example/1' },
  component: SourcePreview,
  decorators: [
    (Story) => (
      <View style={{ backgroundColor: '#000', height: 240 }}>
        <Story />
      </View>
    ),
  ],
} satisfies Meta<typeof SourcePreview>
export default meta

type Story = StoryObj<typeof meta>

export const OverDark: Story = {}
