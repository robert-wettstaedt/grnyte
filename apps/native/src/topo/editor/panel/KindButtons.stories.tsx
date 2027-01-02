import type { Meta, StoryObj } from '@storybook/react-native'
import { nothing } from '../../../auth/story.harness'
import { KindButtons } from './KindButtons'
import type { KindButtonProps } from './kinds'

const button = (label: string, more: Partial<KindButtonProps> = {}): KindButtonProps => ({
  disabled: false,
  label,
  on: false,
  onPress: nothing,
  said: label,
  testID: label,
  ...more,
})

const meta = {
  args: { buttons: [button('Start 1/2'), button('Middle 3'), button('Top 0')], stacked: false },
  component: KindButtons,
} satisfies Meta<typeof KindButtons>
export default meta

type Story = StoryObj<typeof meta>

export const Off: Story = {}
export const On: Story = { args: { buttons: [button('Start 1/2'), button('Middle 3', { on: true }), button('Top 0')] } }
export const Full: Story = {
  args: { buttons: [button('Start 2/2', { disabled: true }), button('Middle 3'), button('Top 1', { disabled: true })] },
}
export const Stacked: Story = { args: { stacked: true } }
