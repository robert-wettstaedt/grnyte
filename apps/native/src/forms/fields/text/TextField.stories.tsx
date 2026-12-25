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
export const Email: Story = { args: { kind: 'email', label: 'Email', name: 'email', placeholder: 'you@example.com' } }
export const Password: Story = {
  args: { kind: 'password', label: 'Password', name: 'password', placeholder: 'Your password', value: 'hunter12' },
}
export const NewPassword: Story = {
  args: { ...Password.args, hint: 'At least 8 characters.', kind: 'newPassword', value: '' },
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

const notes = {
  label: 'Notes',
  multiline: true,
  name: 'notes',
  optional: true,
  placeholder: 'Beta, conditions, who you climbed with',
}
const LINES =
  'Sit start on the left arete.\n\nThe crux is the long move to the sloper: keep the right heel until the hand has settled.'
export const SeveralLines: Story = { args: notes }
export const SeveralLinesFilled: Story = { args: { ...notes, value: LINES } }
/** More than it shows at once: it scrolls inside. */
export const SeveralLinesLong: Story = { args: { ...notes, value: Array(6).fill(LINES).join('\n\n') } }
export const SeveralLinesRequired: Story = { args: { ...notes, optional: false }, decorators: [pressed] }
/** The last of many fields, as on a page: what is typed stays above the keyboard. */
export const SeveralLinesLast: Story = {
  args: notes,
  decorators: [
    (Story) => (
      <>
        {['Area', 'Block', 'Route', 'Grade', 'Rating', 'Date'].map((label) => (
          <TextField key={label} label={label} name={label} onChangeText={nothing} value="" />
        ))}
        <Story />
      </>
    ),
  ],
}
