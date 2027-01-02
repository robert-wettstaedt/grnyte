import type { Meta, StoryObj } from '@storybook/react-native'
import type { ReactNode } from 'react'
import { View } from 'react-native'
import { Icon } from '../icons/Icon'
import { useTheme } from '../theme/useTheme'
import { TabItem } from './TabItem'

function Bar({ children }: { children: ReactNode }) {
  return <View style={{ backgroundColor: useTheme().surface, height: 64, margin: 16, width: 120 }}>{children}</View>
}

const meta = {
  args: {
    icon: (look) => <Icon {...look} name="explore" />,
    label: 'Explore',
    shape: 'pill',
  },
  component: TabItem,
  decorators: [
    (Story) => (
      <Bar>
        <Story />
      </Bar>
    ),
  ],
} satisfies Meta<typeof TabItem>
export default meta

type Story = StoryObj<typeof meta>

export const Pill: Story = {}
export const PillSelected: Story = { args: { isFocused: true } }
export const PillUnread: Story = { args: { unread: 3 } }
export const PillLongLabel: Story = { args: { label: 'Entdecken und mehr' } }
export const Rail: Story = { args: { shape: 'rail' } }
export const RailUnread: Story = { args: { shape: 'rail', unread: 3 } }
export const RailSelected: Story = { args: { isFocused: true, shape: 'rail' } }
