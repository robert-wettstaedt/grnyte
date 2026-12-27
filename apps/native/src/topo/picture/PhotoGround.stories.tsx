import type { Meta, StoryObj } from '@storybook/react-native'
import { View } from 'react-native'
import { PhotoGround } from './PhotoGround'

const meta = {
  component: PhotoGround,
  decorators: [
    (Story) => (
      <View style={{ height: 240, margin: 16 }}>
        <Story />
      </View>
    ),
  ],
} satisfies Meta<typeof PhotoGround>
export default meta

type Story = StoryObj<typeof meta>

export const Loading: Story = { args: { arrived: false, fade: 300, missing: false } }
