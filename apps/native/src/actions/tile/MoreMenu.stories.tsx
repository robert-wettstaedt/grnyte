import type { Meta, StoryObj } from '@storybook/react-native'
import { View } from 'react-native'
import { MoreMenu } from './MoreMenu'

const press = () => {}

const meta: Meta = {
  decorators: [
    (Story) => (
      <View style={{ flexDirection: 'row', margin: 16, maxWidth: 80 }}>
        <Story />
      </View>
    ),
  ],
}
export default meta

export const BlockAdmin: StoryObj = {
  render: () => (
    <MoreMenu
      entries={['edit-topos', 'edit', 'move-on-map', 'move', 'merge', 'delete', 'report']}
      onSelect={press}
      screen="block"
    />
  ),
}
export const AreaMaintainer: StoryObj = {
  render: () => (
    <MoreMenu entries={['add-parking', 'edit', 'reorder-blocks', 'move', 'report']} onSelect={press} screen="area" />
  ),
}
export const Route: StoryObj = {
  render: () => <MoreMenu entries={['edit', 'edit-line', 'report']} onSelect={press} screen="route" />,
}
/** Nothing is drawn. */
export const NoEntries: StoryObj = { render: () => <MoreMenu entries={[]} onSelect={press} screen="parking" /> }
