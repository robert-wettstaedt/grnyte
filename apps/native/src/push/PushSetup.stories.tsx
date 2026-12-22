import type { Meta, StoryObj } from '@storybook/react-native'
import { View } from 'react-native'
import { hangs, nothing } from '../auth/story.harness'
import { PushSetup } from './PushSetup'

const meta = {
  args: {
    onDismiss: nothing,
    onEnable: async () => {},
    onOpenSettings: nothing,
    view: { dismissed: false, state: 'prompt' },
  },
  component: PushSetup,
  decorators: [
    (Story) => (
      <View style={{ padding: 16, paddingTop: 80 }}>
        <Story />
      </View>
    ),
  ],
} satisfies Meta<typeof PushSetup>

export default meta
type Story = StoryObj<typeof meta>

export const Ask: Story = {}
export const AskDismissible: Story = { args: { dismissible: true } }
export const AskBusy: Story = { args: { onEnable: hangs } }
export const Off: Story = { args: { view: { dismissed: false, state: 'denied' } } }
export const Unavailable: Story = { args: { view: { dismissed: false, state: 'unavailable' } } }
/** Nothing shows: allowed, or dismissed on a page that may retire the card. */
export const Allowed: Story = { args: { view: { dismissed: false, state: 'granted' } } }
export const Dismissed: Story = { args: { dismissible: true, view: { dismissed: true, state: 'prompt' } } }
