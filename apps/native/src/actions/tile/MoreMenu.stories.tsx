import type { Meta, StoryObj } from '@storybook/react-native'
import { View } from 'react-native'
import { MoreMenu } from './MoreMenu'

const press = () => {}

const meta: Meta = {
  decorators: [
    (Story) => (
      // The widest a tile gets on iOS.
      <View style={{ margin: 16, width: 120 }}>
        <Story />
      </View>
    ),
  ],
}
export default meta

export const BlockAdmin: StoryObj = {
  render: () => (
    <MoreMenu
      entries={['share', 'edit-topos', 'edit', 'move-on-map', 'move', 'merge', 'delete', 'report']}
      onSelect={press}
      screen="block"
    />
  ),
}
export const AreaMaintainer: StoryObj = {
  render: () => (
    <MoreMenu
      entries={['share', 'add-parking', 'edit', 'reorder-blocks', 'move', 'report']}
      onSelect={press}
      screen="area"
    />
  ),
}
export const Route: StoryObj = {
  render: () => <MoreMenu entries={['share', 'edit', 'edit-line', 'report']} onSelect={press} screen="route" />,
}
