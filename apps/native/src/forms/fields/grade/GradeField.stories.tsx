import type { Meta, StoryObj } from '@storybook/react-native'
import { nothing } from '../../../auth/story.harness'
import { inForm, pressed } from '../check/story.harness'
import { FONT_LADDER } from './fixture'
import { GradeField } from './GradeField'

const meta = {
  args: { grades: FONT_LADDER, label: 'Grade', name: 'gradeFk', onChange: nothing, scale: 'FB', value: undefined },
  component: GradeField,
  decorators: [inForm],
} satisfies Meta<typeof GradeField>

export default meta
type Story = StoryObj<typeof meta>

export const Empty: Story = {}
export const Easy: Story = { args: { value: 1 } }
export const Medium: Story = { args: { value: 7 } }
export const Hard: Story = { args: { value: 12 } }
export const VeryHard: Story = { args: { value: 20 } }
export const Optional: Story = { args: { hint: 'Your own opinion.', optional: true, value: 12 } }
export const Required: Story = { decorators: [pressed] }
/** The second of two Font grades that share a V grade. */
export const VScale: Story = { args: { scale: 'V', value: 6 } }
/** Not read yet. */
export const Waiting: Story = { args: { hint: 'Your own opinion.', optional: true, value: undefined, waiting: true } }
