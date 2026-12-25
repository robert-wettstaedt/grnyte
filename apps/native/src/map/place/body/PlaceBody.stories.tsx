import type { Meta, StoryObj } from '@storybook/react-native'
import { ScrollView } from 'react-native'
import { ActionRow } from '../../../actions/ActionRow'
import { DistanceLine } from '../../location/line/DistanceLine'
import { CoordinatesRow } from './coordinates/CoordinatesRow'
import { PlaceBody } from './PlaceBody'

const nothing = () => undefined
const names = (kind: string, count: number) =>
  Array.from({ length: count }, (_, i) => ({ key: `${kind}-${i + 1}`, name: `${kind} ${i + 1}` }))
const place = { areas: [], blocks: [], located: true, name: '', routeCount: 0, routes: [] }

const meta = {
  args: {
    actions: (
      <ActionRow
        onDirections={nothing}
        onShare={nothing}
        onShowOnMap={nothing}
        save={{ count: 0, onToggle: nothing, saved: false }}
        screen="block"
      />
    ),
    details: {
      ...place,
      kind: 'block',
      parent: { key: 'area-1', name: 'North Forest' },
      routes: ['Arête', 'Left crack', 'Roof'],
    },
    onOpen: nothing,
  },
  component: PlaceBody,
  render: (args) => (
    <ScrollView>
      <PlaceBody {...args} />
    </ScrollView>
  ),
} satisfies Meta<typeof PlaceBody>
export default meta

type Story = StoryObj<typeof meta>

export const Block: Story = {}
export const BlockAway: Story = {
  args: { distance: <DistanceLine kind="distance" onAsk={nothing} words="350 m away" /> },
}
export const BlockAsk: Story = {
  args: { distance: <DistanceLine kind="ask" onAsk={nothing} words="Show distance" /> },
}
export const Sector: Story = { args: { details: { ...place, blocks: names('block', 12), kind: 'sector' } } }
export const Area: Story = { args: { details: { ...place, areas: names('area', 3), kind: 'area' } } }
export const Empty: Story = { args: { details: { ...place, kind: 'block', located: false } } }
export const Parking: Story = {
  args: {
    actions: <ActionRow onDirections={nothing} onShare={nothing} onShowOnMap={nothing} screen="parking" />,
    coordinates: <CoordinatesRow copied={false} onCopy={nothing} words="50.50000°N, 8.25000°E" />,
    details: { ...place, kind: 'parking', parent: { key: 'area-1', name: 'North Forest' } },
    distance: <DistanceLine kind="distance" onAsk={nothing} words="350 m away" />,
  },
}
export const LongParent: Story = {
  args: {
    details: {
      ...place,
      kind: 'parking',
      parent: { key: 'area-1', name: 'The boulders above the old quarry on the far side of the river' },
    },
  },
}
