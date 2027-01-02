import type { Meta, StoryObj } from '@storybook/react-native'
import { useState } from 'react'
import { View } from 'react-native'
import { nothing } from '../auth/story.harness'
import { PushOffer } from './PushOffer'

const meta = {
  args: {
    onDismiss: nothing,
    onEnable: async () => {},
    onOpenSettings: nothing,
    view: { dismissed: false, state: 'prompt' },
  },
  component: PushOffer,
  decorators: [
    (Story) => (
      <View style={{ paddingTop: 64 }}>
        <Story />
      </View>
    ),
  ],
} satisfies Meta<typeof PushOffer>
export default meta
type Story = StoryObj<typeof meta>

export const Ask: Story = {
  render: function Render(args) {
    const [dismissed, setDismissed] = useState(false)
    return <PushOffer {...args} onDismiss={() => setDismissed(true)} view={{ ...args.view, dismissed }} />
  },
}
