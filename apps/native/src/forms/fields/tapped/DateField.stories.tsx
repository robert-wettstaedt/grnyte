import type { Meta, StoryObj } from '@storybook/react-native'
import { nothing } from '../../../auth/story.harness'
import { inForm, pressed } from '../check/story.harness'
import { DateField } from './DateField'

const meta = {
  args: { label: 'Date', max: '2026-12-24', name: 'date', onChange: nothing, value: undefined },
  component: DateField,
  decorators: [inForm],
} satisfies Meta<typeof DateField>

export default meta
type Story = StoryObj<typeof meta>

export const Empty: Story = {}
export const Filled: Story = { args: { value: '2026-12-23' } }
export const Optional: Story = { args: { optional: true } }
/** Its cross empties it. */
export const OptionalFilled: Story = { args: { optional: true, value: '2026-12-23' } }
export const Required: Story = { decorators: [pressed] }
