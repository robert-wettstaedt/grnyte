import type { Meta, StoryObj } from '@storybook/react-native'
import { hangs, nothing, refuses } from '../story.harness'
import { ForgotPasswordScreen } from './ForgotPasswordScreen'

const meta = {
  args: { onSignIn: nothing, onSubmit: refuses('auth_rateLimited') },
  component: ForgotPasswordScreen,
} satisfies Meta<typeof ForgotPasswordScreen>

export default meta
type Story = StoryObj<typeof meta>

export const Empty: Story = {}
export const Contested: Story = { args: { contested: true, email: 'ada@example.com' } }
export const Working: Story = { args: { email: 'ada@example.com', onSubmit: hangs } }
