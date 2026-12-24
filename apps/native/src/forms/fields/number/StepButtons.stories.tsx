import type { Meta, StoryObj } from '@storybook/react-native'
import { nothing } from '../../../auth/story.harness'
import { inForm } from '../check/story.harness'
import { FieldRow } from '../tapped/FieldRow'
import { StepButtons } from './StepButtons'

const meta = {
  args: {
    down: 'Lower Temperature',
    label: 'Temperature',
    max: 40,
    min: -10,
    name: 'temperature',
    onChange: nothing,
    spoken: '12 °C',
    step: 2,
    up: 'Raise Temperature',
    value: 12,
  },
  component: StepButtons,
  decorators: [
    (Story) => (
      <FieldRow failed={false} label="Temperature" name="temperature">
        <Story />
      </FieldRow>
    ),
    inForm,
  ],
} satisfies Meta<typeof StepButtons>

export default meta
type Story = StoryObj<typeof meta>

export const Between: Story = {}
export const AtTheTop: Story = { args: { spoken: '40 °C', value: 40 } }
