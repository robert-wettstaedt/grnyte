import type { Meta, StoryObj } from '@storybook/react-native'
import { Stars } from './Stars'

const meta = { args: { rating: 2 }, component: Stars } satisfies Meta<typeof Stars>
export default meta
type Story = StoryObj<typeof meta>

export const Two: Story = {}
export const None: Story = { args: { rating: 0 } }
export const Three: Story = { args: { rating: 3 } }
