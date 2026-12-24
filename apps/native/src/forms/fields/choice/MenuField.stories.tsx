import type { Meta, StoryObj } from '@storybook/react-native'
import { nothing } from '../../../auth/story.harness'
import { inForm, pressed } from '../check/story.harness'
import { MenuField } from './MenuField'

const meta = {
  args: {
    label: 'Type',
    name: 'type',
    onChange: nothing,
    options: [
      { label: 'Flash', value: 'flash' },
      { label: 'Redpoint', value: 'redpoint' },
    ],
    value: undefined,
  },
  component: MenuField,
  decorators: [inForm],
} satisfies Meta<typeof MenuField>

export default meta
type Story = StoryObj<typeof meta>

export const Empty: Story = {}
export const Chosen: Story = { args: { value: 'redpoint' } }
export const Optional: Story = { args: { hint: 'How you did it.', none: 'No type', optional: true } }
export const Required: Story = { decorators: [pressed] }
/** The label is never cut off. */
export const LongLabel: Story = { args: { label: 'Art und Weise der Begehung', value: 'redpoint' } }
