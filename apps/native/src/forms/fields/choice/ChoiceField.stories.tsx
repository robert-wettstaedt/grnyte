import type { Meta, StoryObj } from '@storybook/react-native'
import { nothing } from '../../../auth/story.harness'
import { inForm } from '../check/story.harness'
import { ChoiceField } from './ChoiceField'

const meta = {
  args: {
    hint: 'You can change it later.',
    label: 'Grade scale',
    name: 'scale',
    onChange: nothing,
    options: [
      { label: 'Fontainebleau', value: 'FB' },
      { label: 'V scale', value: 'V' },
    ],
    value: 'FB',
  },
  component: ChoiceField,
  decorators: [inForm],
} satisfies Meta<typeof ChoiceField>

export default meta
type Story = StoryObj<typeof meta>

export const First: Story = {}
export const Second: Story = { args: { value: 'V' } }
export const Off: Story = { args: { disabled: true } }
