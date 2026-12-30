import type { Meta, StoryObj } from '@storybook/react-native'
import { View } from 'react-native'
import { useTheme } from '../theme/useTheme'
import { ProfileIcon } from './ProfileIcon'
import { TabItem } from './TabItem'

type Props = { name?: string; selected?: boolean }

/** In its tab on the bar's surface, so the colours and the indicator are the bar's own. */
function InTab({ name, selected }: Props) {
  return (
    <View style={{ backgroundColor: useTheme().surface, height: 64, margin: 16, width: 120 }}>
      <TabItem
        icon={(look) => <ProfileIcon {...look} name={name} />}
        isFocused={selected}
        label="Profile"
        shape="pill"
      />
    </View>
  )
}

const meta = {
  component: InTab,
} satisfies Meta<typeof InTab>
export default meta

type Story = StoryObj<typeof meta>

export const Letter: Story = { args: { name: 'ada' } }
export const Selected: Story = { args: { name: 'ada', selected: true } }
export const NameNotSynced: Story = {}
export const NameNotSyncedSelected: Story = { args: { selected: true } }
