import type { Meta, StoryObj } from '@storybook/react-native'
import { inForm } from '../check/story.harness'
import { FieldRow } from './FieldRow'

const meta = {
  // Without a control: each system takes only its own.
  args: {
    children: null,
    failed: false,
    label: 'Rating',
    name: 'rating',
    note: 'Optional. Very good: Worth seeking out.',
  },
  component: FieldRow,
  decorators: [inForm],
} satisfies Meta<typeof FieldRow>

export default meta
type Story = StoryObj<typeof meta>

export const Note: Story = {}
export const Failed: Story = { args: { failed: true, note: 'This field is required' } }
