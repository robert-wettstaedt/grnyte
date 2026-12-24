import type { Meta, StoryObj } from '@storybook/react-native'
import { nothing } from '../../../auth/story.harness'
import { FormBody } from '../../FormBody'
import { CheckContext } from '../check/CheckContext'
import { TextField } from '../text/TextField'
import { FieldGroup } from './FieldGroup'

const meta = {
  args: {
    children: ['Name', 'Path', 'Note'].map((label) => (
      <TextField key={label} label={label} name={label} onChangeText={nothing} optional={label === 'Note'} value="" />
    )),
  },
  component: FieldGroup,
  decorators: [
    (Story) => (
      <FormBody busy={false} title="Sample form">
        <Story />
      </FormBody>
    ),
  ],
} satisfies Meta<typeof FieldGroup>

export default meta
type Story = StoryObj<typeof meta>

export const Empty: Story = {}
/** The group keeps its shape: a message only makes its field taller. */
export const Failed: Story = {
  decorators: [
    (Story) => (
      <CheckContext value={{ asked: 1, claim: () => false }}>
        <Story />
      </CheckContext>
    ),
  ],
}
