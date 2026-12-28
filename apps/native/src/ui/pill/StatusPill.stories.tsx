import type { Meta, StoryObj } from '@storybook/react-native'
import { View } from 'react-native'
import { StatusPill } from './StatusPill'

const meta = {
  args: { offer: { kind: 'syncing' } },
  component: StatusPill,
  decorators: [
    (Story) => (
      <View style={{ alignItems: 'center', padding: 16 }}>
        <Story />
      </View>
    ),
  ],
} satisfies Meta<typeof StatusPill>
export default meta

type Story = StoryObj<typeof meta>

export const Syncing: Story = {}
export const Status: Story = { args: { offer: { kind: 'status', label: 'Uploading 2 of 12 changes' } } }
export const Hint: Story = { args: { offer: { kind: 'hint', label: 'Move the map to set the location' } } }
export const Action: Story = {
  args: { offer: { icon: 'arrow-up-down', kind: 'action', label: '3 new', onPress: () => {} } },
}
export const Dismiss: Story = {
  args: {
    offer: {
      announcement: 'Map shows matches for Egg',
      dismissLabel: 'Clear search',
      icon: 'search',
      kind: 'dismiss',
      label: 'Egg',
      onDismiss: () => {},
    },
  },
}
export const DismissLong: Story = {
  args: {
    offer: {
      announcement: 'Map shows matches for a long search',
      dismissLabel: 'Clear search',
      icon: 'search',
      kind: 'dismiss',
      label: 'A search for a boulder with a very long name that does not fit',
      onDismiss: () => {},
    },
  },
}
