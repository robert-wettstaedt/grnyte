import type { Meta, StoryObj } from '@storybook/react-native'
import { View } from 'react-native'
import { ActionTile } from './ActionTile'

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

export const Plain: StoryObj = { render: () => <ActionTile icon="share" label="Share" onPress={press} /> }
export const Off: StoryObj = {
  render: () => <ActionTile icon="bookmark" label="Favorite" onPress={press} selected={false} />,
}
export const On: StoryObj = {
  render: () => <ActionTile count={3} icon="bookmark" label="Favorite" onPress={press} selected />,
}
export const ManySavers: StoryObj = {
  render: () => <ActionTile count={120} icon="bookmark" label="Favorite" onPress={press} selected={false} />,
}
export const Main: StoryObj = {
  render: () => <ActionTile icon="navigation" label="Directions" labelled main onPress={press} />,
}
export const Labelled: StoryObj = {
  render: () => <ActionTile icon="map-pin" label="Map" labelled onPress={press} />,
}
