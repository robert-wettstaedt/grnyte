import type { Meta, StoryObj } from '@storybook/react-native'
import { useState } from 'react'
import { inForm } from '../../../forms/fields/check/story.harness'
import { TemperatureField } from './TemperatureField'

const meta = {
  args: { imperial: false, onChange: () => undefined, value: null },
  component: TemperatureField,
  decorators: [inForm],
  render: function Field(args) {
    const [value, setValue] = useState(args.value ?? null)
    if (args.waiting) return <TemperatureField {...args} />
    return <TemperatureField {...args} onChange={setValue} value={value} />
  },
} satisfies Meta<typeof TemperatureField>

export default meta
type Story = StoryObj<typeof meta>

export const Empty: Story = {}
export const Filled: Story = { args: { value: 12 } }
/** 60 stays 60 once it is typed, although 61 is what the stored 16 °C reads as. */
export const Fahrenheit: Story = { args: { imperial: true, value: 16 } }
/** Kept until it is changed. */
export const OutsideTheRange: Story = { args: { value: 45 } }
/** Not read yet. */
export const Waiting: Story = { args: { value: undefined, waiting: true } }
