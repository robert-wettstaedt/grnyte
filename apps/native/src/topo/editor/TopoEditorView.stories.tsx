import type { Meta, StoryObj } from '@storybook/react-native'
import { withMedia, withMediaOffline } from '../../media/stories.fixture'
import { EditorStory } from './story.harness'

const LONG = 'The long way round the corner to the very last hold of the boulder'

const meta = { component: EditorStory, decorators: [withMedia] } satisfies Meta<typeof EditorStory>
export default meta

type Story = StoryObj<typeof meta>

/** Tap a line to draw on it. "Routes" takes the second one. */
export const NoLineSelected: Story = {}
export const LineSelected: Story = { args: { start: { selectedRouteFk: 2 } } }
export const PointSelected: Story = { args: { point: 1, start: { selectedRouteFk: 2 } } }
export const PlacingMiddle: Story = { args: { start: { pointType: 'middle', selectedRouteFk: 2 } } }
export const BothStarts: Story = { args: { start: { selectedRouteFk: 3 } } }
/** A route that has no point yet. */
export const EmptyLine: Story = {
  args: {
    start: { docs: new Map([[1, [{ points: [], routeFk: 2, topType: 'top' }]]]), selectedRouteFk: 2 },
  },
}
export const LongName: Story = { args: { name: LONG, start: { selectedRouteFk: 2 } } }
export const TallPhoto: Story = {
  args: { start: { selectedRouteFk: 2 }, topo: { height: 4000, path: '/topo.jpg', width: 3000 } },
}
export const Conflict: Story = { args: { conflict: true, start: { selectedRouteFk: 2 } } }
export const SaveRefused: Story = {
  args: { notice: 'Saving failed. Your lines are still here, so you can save again.' },
}
export const Loading: Story = { args: { loading: true, topo: undefined } }
export const PhotoMissing: Story = {
  args: { start: { selectedRouteFk: 2 }, topo: { height: 3000, path: '/fail.jpg', width: 3000 } },
}
export const PhotoOffline: Story = { ...PhotoMissing, decorators: [withMediaOffline] }
export const OldFormat: Story = { args: { readOnly: true } }
