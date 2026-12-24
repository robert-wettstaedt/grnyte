import type { Meta, StoryObj } from '@storybook/react-native'
import { nothing } from '../../../auth/story.harness'
import { inForm, pressed } from '../check/story.harness'
import { NumberField } from './NumberField'

const meta = {
  args: {
    label: 'Temperature',
    max: 40,
    min: -10,
    name: 'temperature',
    onChange: nothing,
    step: 2,
    unit: '°C',
    value: undefined,
  },
  component: NumberField,
  decorators: [inForm],
} satisfies Meta<typeof NumberField>

export default meta
type Story = StoryObj<typeof meta>

export const Empty: Story = {}
export const Filled: Story = { args: { value: 12 } }
export const Negative: Story = { args: { value: -4 } }
export const Optional: Story = { args: { hint: 'Puts your grade opinion in context.', optional: true, value: 12 } }
export const Required: Story = { decorators: [pressed] }
/** Without a step it is a text field on the number keyboard. */
const plain = { decimals: 2, label: 'Opacity', max: 1, min: 0, name: 'opacity', placeholder: '1', step: undefined }
export const Plain: Story = { args: plain }
export const PlainFilled: Story = { args: { ...plain, optional: true, value: 0.5 } }
