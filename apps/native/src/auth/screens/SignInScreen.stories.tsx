import type { Meta, StoryObj } from '@storybook/react-native'
import { hangs, nothing, refuses } from '../story.harness'
import { SignInScreen } from './SignInScreen'

const meta = {
  args: {
    onForgot: nothing,
    onOpenLegal: nothing,
    onSubmit: refuses('auth_unexpectedError'),
    onSwitch: nothing,
  },
  component: SignInScreen,
} satisfies Meta<typeof SignInScreen>

export default meta
type Story = StoryObj<typeof meta>

export const Empty: Story = {}
export const Prefilled: Story = { args: { email: 'ada@example.com' } }
export const Refuses: Story = { args: { email: 'ada@example.com', onSubmit: refuses('auth_invalidCredentials') } }
export const Working: Story = { args: { email: 'ada@example.com', onSubmit: hangs } }
export const CreateAccount: Story = { args: { create: true } }
export const BreachedPassword: Story = {
  args: { create: true, email: 'ada@example.com', onSubmit: refuses('auth_passwordBreached', 'password') },
}
