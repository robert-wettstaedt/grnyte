import type { Meta, StoryObj } from '@storybook/react-native'
import { hangs, nothing, refuses } from '../story.harness'
import { ProfileScreen } from './ProfileScreen'

const meta = {
  args: { onOpenLegal: nothing, onSignOut: nothing, onSubmit: refuses('auth_usernameInvalid', 'username') },
  component: ProfileScreen,
} satisfies Meta<typeof ProfileScreen>

export default meta
type Story = StoryObj<typeof meta>

export const Empty: Story = {}
export const Working: Story = { args: { onSubmit: hangs } }
