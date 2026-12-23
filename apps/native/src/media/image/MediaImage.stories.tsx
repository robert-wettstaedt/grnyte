import type { Meta, StoryObj } from '@storybook/react-native'
import { Text } from 'react-native'
import { FAILED, LOADED, withMedia } from '../stories.fixture'
import { MediaImage } from './MediaImage'

const meta = {
  args: { fit: 'contain', missing: <Text>Did not load</Text>, source: LOADED, style: { height: 200, width: 200 } },
  component: MediaImage,
  decorators: [withMedia],
} satisfies Meta<typeof MediaImage>
export default meta

type Story = StoryObj<typeof meta>

export const Loaded: Story = {}
export const Failed: Story = { args: { source: FAILED } }
