import { PowerSyncContext } from '@powersync/react'
import type { Meta, StoryObj } from '@storybook/react-native'
import type { ComponentProps } from 'react'
import { Text } from 'react-native'
import { AccountMedia } from './AccountMedia'

const offline = {
  currentStatus: { connected: false, forStream: () => undefined },
  registerListener: () => () => {},
} as unknown as ComponentProps<typeof PowerSyncContext.Provider>['value']

const meta = {
  args: {
    account: 'account',
    apiOrigin: 'https://api.example',
    children: <Text>The signed-in screens</Text>,
    streamHost: 'video.example',
    token: undefined,
  },
  component: AccountMedia,
  decorators: [(Story) => <PowerSyncContext.Provider value={offline}>{Story()}</PowerSyncContext.Provider>],
} satisfies Meta<typeof AccountMedia>
export default meta

type Story = StoryObj<typeof meta>

export const Offline: Story = {}
