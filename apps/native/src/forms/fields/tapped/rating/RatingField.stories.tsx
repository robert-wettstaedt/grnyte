import type { Meta, StoryObj } from '@storybook/react-native'
import { nothing } from '../../../../auth/story.harness'
import { inForm, pressed } from '../../check/story.harness'
import { RatingField } from './RatingField'

const meta = {
  args: { label: 'Rating', name: 'rating', onChange: nothing, value: undefined },
  component: RatingField,
  decorators: [inForm],
} satisfies Meta<typeof RatingField>

export default meta
type Story = StoryObj<typeof meta>

export const Empty: Story = {}
export const One: Story = { args: { value: 1 } }
export const Two: Story = { args: { optional: true, value: 2 } }
export const Three: Story = { args: { value: 3 } }
export const Required: Story = { decorators: [pressed] }
/** Not read yet. */
export const Waiting: Story = { args: { optional: true, value: undefined, waiting: true } }
