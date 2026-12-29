import type { Meta, StoryObj } from '@storybook/react-native'
import { nothing } from '../../../../auth/story.harness'
import { inForm } from '../../check/story.harness'
import { StepValue } from './StepValue'

const meta = {
  args: {
    children: undefined,
    down: 'Lower Temperature',
    max: 40,
    min: -10,
    name: 'temperature',
    onChange: nothing,
    spoken: '12 °C',
    step: 2,
    up: 'Raise Temperature',
    value: 12,
  },
  component: StepValue,
  decorators: [inForm],
} satisfies Meta<typeof StepValue>

export default meta
type Story = StoryObj<typeof meta>

export const Between: Story = {}
export const AtTheTop: Story = { args: { spoken: '40 °C', value: 40 } }
