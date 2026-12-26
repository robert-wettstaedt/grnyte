import type { Meta, StoryObj } from '@storybook/react-native'
import { TypeBadge } from './TypeBadge'

const meta = { args: { type: 'flash' }, component: TypeBadge } satisfies Meta<typeof TypeBadge>
export default meta
type Story = StoryObj<typeof meta>

export const Flash: Story = {}
export const Redpoint: Story = { args: { type: 'redpoint' } }
export const Attempt: Story = { args: { type: 'attempt' } }
export const Repeat: Story = { args: { type: 'repeat' } }
