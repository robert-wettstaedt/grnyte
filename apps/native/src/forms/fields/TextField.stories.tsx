import type { Meta, StoryObj } from '@storybook/react-native'
import { nothing } from '../../auth/story.harness'
import { FormBody } from '../FormBody'
import { CheckContext } from './CheckContext'
import { FieldGroup } from './FieldGroup'
import { TextField } from './TextField'

const meta = {
  args: { label: 'Name', name: 'name', onChangeText: nothing, placeholder: 'Its name', value: '' },
  component: TextField,
  decorators: [
    (Story) => (
      <FormBody busy={false} title="Sample form">
        <FieldGroup>
          <Story />
        </FieldGroup>
      </FormBody>
    ),
  ],
} satisfies Meta<typeof TextField>

export default meta
type Story = StoryObj<typeof meta>

export const Empty: Story = {}
export const Filled: Story = { args: { value: 'North Forest' } }
export const Hint: Story = { args: { hint: 'Everybody in the region sees it.' } }
export const Optional: Story = { args: { hint: 'Everybody in the region sees it.', optional: true } }
/** After a press on the action while it was empty. */
export const Required: Story = {
  decorators: [
    (Story) => (
      <CheckContext value={{ asked: 1, claim: () => false }}>
        <Story />
      </CheckContext>
    ),
  ],
}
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
export const LongLabel: Story = { args: { label: 'Beschreibung des Zustiegs', placeholder: 'So kommst du hin' } }
