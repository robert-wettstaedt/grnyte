import type { Meta, StoryObj } from '@storybook/react-native'
import { useState } from 'react'
import { nothing } from '../../../../auth/story.harness'
import { inForm, pressed } from '../../check/story.harness'
import { DateField } from './DateField'

const meta = {
  args: { label: 'Date', max: '2026-12-24', name: 'date', onChange: nothing, value: undefined },
  component: DateField,
  decorators: [inForm],
  render: function Kept(args) {
    const [value, setValue] = useState(args.value)
    if (args.waiting) return <DateField {...args} />
    return <DateField {...args} onChange={setValue} value={value} />
  },
} satisfies Meta<typeof DateField>

export default meta
type Story = StoryObj<typeof meta>

export const Empty: Story = {}
export const Filled: Story = { args: { value: '2026-12-23' } }
export const Optional: Story = { args: { optional: true } }
export const OptionalFilled: Story = { args: { optional: true, value: '2026-12-23' } }
export const EmptyInAConflict: Story = { args: { conflicting: true, optional: true } }
export const Required: Story = { decorators: [pressed] }
/** Not read yet. */
export const Waiting: Story = { args: { value: undefined, waiting: true } }
