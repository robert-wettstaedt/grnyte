import type { Meta, StoryObj } from '@storybook/react-native'
import { Text } from 'react-native'
import { AuthPage } from './AuthPage'

const meta = {
  args: {
    children: <Text>The form goes here.</Text>,
    subtitle: 'Sign in to your areas, topos and session logs.',
    title: 'Sign in',
  },
  component: AuthPage,
} satisfies Meta<typeof AuthPage>

export default meta
type Story = StoryObj<typeof meta>

export const Plain: Story = {}
export const Refused: Story = { args: { refusal: { code: 'auth_invalidCredentials' } } }
/** A refusal that names a field is the field's to show. */
export const FieldRefusal: Story = { args: { refusal: { code: 'auth_passwordTooShort', field: 'password' } } }
