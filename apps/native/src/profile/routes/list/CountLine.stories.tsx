import type { Meta, StoryObj } from '@storybook/react-native'
import { CountLine } from './CountLine'

const meta = { args: { value: '24 routes' }, component: CountLine } satisfies Meta<typeof CountLine>

export default meta

type Story = StoryObj<typeof meta>

export const Counted: Story = {}
export const Waiting: Story = { args: { value: undefined } }
