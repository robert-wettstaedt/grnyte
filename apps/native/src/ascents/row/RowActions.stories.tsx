import type { Meta, StoryObj } from '@storybook/react-native'
import { RowActions } from './RowActions'

const meta = {
  args: { actions: ['edit', 'delete'], onAction: () => undefined },
  component: RowActions,
} satisfies Meta<typeof RowActions>
export default meta
type Story = StoryObj<typeof meta>

export const Own: Story = {}
export const Theirs: Story = { args: { actions: ['report'] } }
