import type { Meta, StoryObj } from '@storybook/react-native'
import { Avatar } from './Avatar'

const meta = { args: { name: 'Mara' }, component: Avatar } satisfies Meta<typeof Avatar>
export default meta
type Story = StoryObj<typeof meta>

export const InARow: Story = {}
export const OnTheProfile: Story = { args: { size: 80 } }
export const Unnamed: Story = { args: { name: null } }
export const Symbol: Story = { args: { icon: 'award', name: null } }
export const Loading: Story = { args: { name: undefined, size: 80 } }
