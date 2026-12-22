import type { Meta, StoryObj } from '@storybook/react-native'
import { nothing } from '../story.harness'
import { Field } from './Field'

const meta = {
  args: { kind: 'email', label: 'Email', name: 'email', onChangeText: nothing, value: '' },
  component: Field,
} satisfies Meta<typeof Field>

export default meta
type Story = StoryObj<typeof meta>

export const Email: Story = {}
export const Filled: Story = { args: { value: 'ada@example.com' } }
export const Password: Story = {
  args: {
    hint: 'At least 8 characters.',
    kind: 'newPassword',
    label: 'Password',
    name: 'password',
    value: 'correct horse',
  },
}
export const Refused: Story = {
  args: {
    kind: 'newPassword',
    label: 'Password',
    name: 'password',
    refusal: { code: 'auth_passwordTooShort', field: 'password' },
    value: 'short',
  },
}
export const Code: Story = {
  args: { hint: 'It works for 10 minutes.', kind: 'code', label: 'Code', name: 'code', value: '1234' },
}
