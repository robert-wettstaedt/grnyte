import type { Meta, StoryObj } from '@storybook/react-native'
import { ToastAction } from './ToastAction'

const meta = {
  args: { label: 'Undo', onPress: () => {}, testID: 'toastAction' },
  component: ToastAction,
} satisfies Meta<typeof ToastAction>
export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Busy: Story = { args: { busy: true } }
export const Done: Story = { args: { done: { label: 'Copied', shown: true }, label: 'Copy' } }
