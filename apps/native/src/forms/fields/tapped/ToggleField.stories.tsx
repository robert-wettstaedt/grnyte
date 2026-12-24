import type { Meta, StoryObj } from '@storybook/react-native'
import { nothing } from '../../../auth/story.harness'
import { inForm } from '../check/story.harness'
import { ToggleField } from './ToggleField'

const meta = {
  args: { label: 'Estimated position', name: 'estimated', onChange: nothing, value: false },
  component: ToggleField,
  decorators: [inForm],
} satisfies Meta<typeof ToggleField>

export default meta
type Story = StoryObj<typeof meta>

export const Off: Story = {}
export const On: Story = { args: { value: true } }
export const Hint: Story = { args: { hint: 'Others see that the point is only roughly right.' } }
