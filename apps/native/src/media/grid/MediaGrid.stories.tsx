import type { Meta, StoryObj } from '@storybook/react-native'
import { FILES, withMedia } from '../stories.fixture'
import { MediaGrid } from './MediaGrid'

const meta = {
  args: { files: FILES, onOpen: () => {}, padding: { left: 16, right: 16 } },
  component: MediaGrid,
  decorators: [withMedia],
} satisfies Meta<typeof MediaGrid>
export default meta

type Story = StoryObj<typeof meta>

export const Page: Story = {}
export const Form: Story = { args: { compact: true } }
