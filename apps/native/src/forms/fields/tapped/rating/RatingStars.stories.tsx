import { Host } from '@expo/ui'
import type { Meta, StoryObj } from '@storybook/react-native'
import { RatingStars } from './RatingStars'

const meta = {
  args: { value: 2 },
  component: RatingStars,
  decorators: [
    (Story) => (
      <Host matchContents>
        <Story />
      </Host>
    ),
  ],
} satisfies Meta<typeof RatingStars>

export default meta
type Story = StoryObj<typeof meta>

export const Two: Story = {}
export const None: Story = { args: { value: 0 } }
