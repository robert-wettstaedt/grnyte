import type { Meta, StoryObj } from '@storybook/react-native'
import { View } from 'react-native'
import { Icon } from '../icons/Icon'
import { BAR_COLORS } from './barColors'
import { TabItem } from './TabItem'

const meta = {
  args: {
    colors: BAR_COLORS.light,
    icon: (color) => <Icon color={color} name="explore" />,
    label: 'Explore',
    shape: 'pill',
  },
  component: TabItem,
  decorators: [
    (Story, { args }) => (
      <View style={{ backgroundColor: args.colors.container, height: 64, margin: 16, width: 120 }}>
        <Story />
      </View>
    ),
  ],
} satisfies Meta<typeof TabItem>
export default meta

type Story = StoryObj<typeof meta>

export const Pill: Story = {}
export const PillSelected: Story = { args: { isFocused: true } }
export const PillSelectedDark: Story = { args: { colors: BAR_COLORS.dark, isFocused: true } }
export const PillLongLabel: Story = { args: { label: 'Entdecken und mehr' } }
export const Rail: Story = { args: { shape: 'rail' } }
export const RailSelected: Story = { args: { isFocused: true, shape: 'rail' } }
export const RailSelectedDark: Story = { args: { colors: BAR_COLORS.dark, isFocused: true, shape: 'rail' } }
