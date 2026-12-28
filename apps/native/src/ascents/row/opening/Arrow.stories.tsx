import type { Meta, StoryObj } from '@storybook/react-native'
import { Arrow } from './Arrow'

const meta = { args: { expanded: false, shown: true }, component: Arrow } satisfies Meta<typeof Arrow>
export default meta
type Story = StoryObj<typeof meta>

export const Down: Story = {}
export const Up: Story = { args: { expanded: true } }
