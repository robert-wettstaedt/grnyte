import type { Meta, StoryObj } from '@storybook/react-native'
import { nothing } from '../../../auth/story.harness'
import { FormBody } from '../../FormBody'
import { TextField } from '../text/TextField'
import { FieldCards } from './FieldCards'

const meta = {
  args: {
    apart: false,
    fields: ['Name', 'Path', 'Note'].map((label) => [
      <TextField key={label} label={label} name={label} onChangeText={nothing} value="" />,
    ]),
    moves: false,
  },
  component: FieldCards,
  decorators: [
    (Story) => (
      <FormBody busy={false}>
        <Story />
      </FormBody>
    ),
  ],
} satisfies Meta<typeof FieldCards>

export default meta
type Story = StoryObj<typeof meta>

export const Together: Story = {}
export const Apart: Story = { args: { apart: true } }
