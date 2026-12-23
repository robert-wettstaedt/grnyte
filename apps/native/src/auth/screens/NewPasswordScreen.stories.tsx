import type { Meta, StoryObj } from '@storybook/react-native'
import { hangs, nothing, refuses } from '../story.harness'
import { NewPasswordScreen } from './NewPasswordScreen'

const meta = {
  args: { onSignIn: nothing, onSubmit: refuses('auth_passwordBreached', 'password'), reset: true },
  component: NewPasswordScreen,
} satisfies Meta<typeof NewPasswordScreen>

export default meta
type Story = StoryObj<typeof meta>

export const Reset: Story = {}
export const ContestedSignUp: Story = { args: { reset: false } }
export const Working: Story = { args: { onSubmit: hangs } }
