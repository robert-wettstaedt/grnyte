import type { Meta, StoryObj } from '@storybook/react-native'
import { View } from 'react-native'
import { withMedia } from '../../stories.fixture'
import { Photo } from './Photo'

const meta = {
  args: {
    aspect: 1,
    box: { height: 240, width: 320 },
    onAspect: () => {},
    onTried: () => {},
    original: false,
    path: '/photo.jpg',
    pixels: 12_000_000,
  },
  component: Photo,
  decorators: [
    withMedia,
    (Story) => (
      <View style={{ backgroundColor: '#000', height: 240 }}>
        <Story />
      </View>
    ),
  ],
} satisfies Meta<typeof Photo>
export default meta

type Story = StoryObj<typeof meta>

export const Loaded: Story = {}
export const Failed: Story = { args: { path: '/fail.jpg' } }
