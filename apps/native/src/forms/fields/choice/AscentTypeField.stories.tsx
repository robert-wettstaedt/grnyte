import type { Meta, StoryObj } from '@storybook/react-native'
import { nothing } from '../../../auth/story.harness'
import { inForm, pressed } from '../check/story.harness'
import { AscentTypeField } from './AscentTypeField'

const meta = {
  args: { name: 'type', onChange: nothing, value: undefined },
  component: AscentTypeField,
  decorators: [inForm],
} satisfies Meta<typeof AscentTypeField>

export default meta
type Story = StoryObj<typeof meta>

export const Empty: Story = {}
export const Flash: Story = { args: { value: 'flash' } }
export const Redpoint: Story = { args: { value: 'redpoint' } }
export const Attempt: Story = { args: { value: 'attempt' } }
export const Repeat: Story = { args: { value: 'repeat' } }
export const Required: Story = { decorators: [pressed] }
/** Not read yet. */
export const Waiting: Story = { args: { value: undefined, waiting: true } }
