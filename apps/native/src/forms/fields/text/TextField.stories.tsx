import type { Meta, StoryObj } from '@storybook/react-native'
import { nothing } from '../../../auth/story.harness'
import { CheckContext } from '../check/CheckContext'
import { inForm, pressed } from '../check/story.harness'
import { TextField } from './TextField'

const meta = {
  args: { label: 'Name', name: 'name', onChangeText: nothing, placeholder: 'Its name', value: '' },
  component: TextField,
  decorators: [inForm],
} satisfies Meta<typeof TextField>

export default meta
type Story = StoryObj<typeof meta>

export const Empty: Story = {}
export const Filled: Story = { args: { value: 'North Forest' } }
export const Hint: Story = { args: { hint: 'Everybody in the region sees it.' } }
export const Optional: Story = { args: { hint: 'Everybody in the region sees it.', optional: true } }
export const Required: Story = { decorators: [pressed] }
export const Refused: Story = {
  args: { value: 'N' },
  decorators: [
    (Story) => (
      <CheckContext
        value={{
          asked: 0,
          claim: () => false,
          refusal: { code: 'auth_passwordTooShort', field: 'name' },
        }}
      >
        <Story />
      </CheckContext>
    ),
  ],
}
/** With the focus the cross takes the error icon's place on Android. */
export const OptionalRefused: Story = { args: { optional: true, value: 'N' }, decorators: Refused.decorators }
export const OptionalFilled: Story = {
  args: { hint: 'Everybody in the region sees it.', optional: true, value: 'North Forest' },
}
/** The chosen one of two versions is empty. */
export const EmptyVersion: Story = { args: { ...Optional.args, conflicting: true } }
export const Name: Story = { args: { kind: 'name', label: 'Area name', name: 'name', value: 'Nagoldtal' } }
export const Email: Story = { args: { kind: 'email', label: 'Email', name: 'email', placeholder: 'you@example.com' } }
export const Password: Story = {
  args: { kind: 'password', label: 'Password', name: 'password', placeholder: 'Your password', value: 'hunter12' },
}
export const NewPassword: Story = {
  args: { ...Password.args, hint: 'At least 8 characters.', kind: 'newPassword', value: '', waiting: false },
}
/** The eye stays where Android would draw the error icon. */
export const PasswordRefused: Story = {
  args: Password.args,
  decorators: [
    (Story) => (
      <CheckContext
        value={{ asked: 0, claim: () => false, refusal: { code: 'auth_invalidCredentials', field: 'password' } }}
      >
        <Story />
      </CheckContext>
    ),
  ],
}
export const Username: Story = { args: { kind: 'username', label: 'Username', name: 'username', placeholder: 'ada' } }
export const Code: Story = { args: { kind: 'code', label: 'Code', name: 'code', placeholder: '12345678' } }
export const LongLabel: Story = { args: { label: 'Beschreibung des Zustiegs', placeholder: 'So kommst du hin' } }
/** Not read yet. */
export const Waiting: Story = { args: { hint: 'Everybody in the region sees it.', value: undefined, waiting: true } }
