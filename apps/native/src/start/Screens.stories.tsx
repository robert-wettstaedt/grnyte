import { PowerSyncContext } from '@powersync/react'
import type { Meta, StoryObj } from '@storybook/react-native'
import type { ComponentProps } from 'react'
import { nothing } from '../auth/story.harness'
import { Screens } from './Screens'

// A database that never syncs: the story shows the step a new account starts on.
const unsynced = {
  currentStatus: { forStream: () => undefined, lastSyncedAt: undefined },
  getOptional: async () => null,
  registerListener: () => nothing,
} as unknown as ComponentProps<typeof PowerSyncContext.Provider>['value']

const meta = {
  args: {
    account: 'account',
    completeProfile: async () => ({ ok: false, refusal: { code: 'auth_usernameInvalid', field: 'username' } }),
    locale: 'en',
    newAccount: true,
    onOpenLegal: nothing,
    onShown: nothing,
    onSignOut: nothing,
    sessionEnded: async () => false,
  },
  component: Screens,
  decorators: [(Story) => <PowerSyncContext.Provider value={unsynced}>{Story()}</PowerSyncContext.Provider>],
} satisfies Meta<typeof Screens>

export default meta
type Story = StoryObj<typeof meta>

export const NewAccount: Story = {}
