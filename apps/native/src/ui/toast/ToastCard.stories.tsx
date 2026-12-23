import type { Meta, StoryObj } from '@storybook/react-native'
import { View } from 'react-native'
import { ToastCard } from './ToastCard'

const undo = { label: 'Undo', onPress: () => {} }

const meta = {
  args: {
    leaving: false,
    onAct: () => {},
    onClose: () => {},
    onGone: () => {},
    toast: { busy: false, id: 1, title: 'Route deleted', type: 'info' },
  },
  component: ToastCard,
  decorators: [
    (Story) => (
      <View style={{ padding: 16 }}>
        <Story />
      </View>
    ),
  ],
} satisfies Meta<typeof ToastCard>
export default meta

type Story = StoryObj<typeof meta>

export const Undo: Story = { args: { toast: { ...meta.args.toast, action: undo } } }
export const Undoing: Story = { args: { toast: { ...meta.args.toast, action: undo, busy: true } } }
export const Success: Story = { args: { toast: { ...meta.args.toast, title: 'Saved', type: 'success' } } }
export const Failure: Story = {
  args: { toast: { ...meta.args.toast, title: 'Something went wrong. Please try again.', type: 'error' } },
}
export const LongTitle: Story = {
  args: {
    toast: {
      ...meta.args.toast,
      action: undo,
      title: 'Ascent of "The very long route name that does not fit" moved to another block',
    },
  },
}
