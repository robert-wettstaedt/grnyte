import type { Meta, StoryObj } from '@storybook/react-native'
import { LOADED } from '../stories.fixture'
import { ImageRequest } from './ImageRequest'

const meta = {
  args: { fit: 'contain', onFailed: () => {}, source: LOADED, style: { height: 200, width: 200 }, tried: 'story' },
  component: ImageRequest,
} satisfies Meta<typeof ImageRequest>
export default meta

type Story = StoryObj<typeof meta>

export const Loaded: Story = {}
