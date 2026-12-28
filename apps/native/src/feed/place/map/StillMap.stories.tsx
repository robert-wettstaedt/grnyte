import type { Meta, StoryObj } from '@storybook/react-native'
import { StyleSheet, View } from 'react-native'
import { withMedia } from '../../../media/stories.fixture'
import { StillMap } from './StillMap'

const meta = {
  args: {
    children: (spots) =>
      spots.map(({ x, y }, index) => <View key={index} style={[styles.dot, { left: x - 4, top: y - 4 }]} />),
    points: [{ lat: 47.9959, long: 7.8522 }],
  },
  component: StillMap,
  decorators: [withMedia],
} satisfies Meta<typeof StillMap>
export default meta
type Story = StoryObj<typeof meta>

const styles = StyleSheet.create({
  dot: { backgroundColor: 'red', borderRadius: 4, height: 8, position: 'absolute', width: 8 },
})

export const OnePoint: Story = {}
export const SeveralPoints: Story = {
  args: {
    points: [
      { lat: 47.9959, long: 7.8522 },
      { lat: 47.9976, long: 7.8421 },
      { lat: 47.9942, long: 7.8466 },
    ],
  },
}
