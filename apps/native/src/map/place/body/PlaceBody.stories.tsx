import type { Meta, StoryObj } from '@storybook/react-native'
import { ScrollView } from 'react-native'
import { ActionRow } from '../../../actions/ActionRow'
import { withMedia } from '../../../media/stories.fixture'
import { ROW_TOPO, ROW_TOPO_GONE } from '../../../topo/drawing/stories.fixture'
import { GroupPage } from '../../../ui/group.fixture'
import { DistanceLine } from '../../location/line/DistanceLine'
import { CoordinatesRow } from './coordinates/CoordinatesRow'
import type { PlaceLink, RouteLink } from './data/details'
import { PlaceBody } from './PlaceBody'

const nothing = () => undefined
const names = (kind: 'area' | 'block', count: number): PlaceLink[] =>
  Array.from({ length: count }, (_, i) => ({
    key: `${kind}-${i + 1}`,
    kind,
    name: `${kind} ${i + 1}`,
    // The last block has no photo.
    topo: kind === 'block' && i + 1 < count ? { view: ROW_TOPO.view } : undefined,
  }))
const route = (id: number, name: string, gradeFk?: number, rating = 0): RouteLink => ({
  gradeFk,
  id,
  kind: 'route',
  name,
  rating,
})
const north: PlaceLink = { key: 'area-1', kind: 'sector', name: 'North Forest' }
const place = { areas: [], blocks: [], located: true, name: '', routeCount: 0, routes: [] }

const meta = {
  args: {
    actions: (
      <ActionRow
        menu={{ entries: ['report'], onSelect: nothing }}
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
      parent: north,
      routes: [
        { ...route(1, 'Arête', 21, 2), topo: ROW_TOPO },
        { ...route(2, 'Left crack', 12), topo: ROW_TOPO_GONE },
        route(3, 'The long way around the roof', undefined, 1),
      ],
    },
    gradeOf: (gradeFk) => (gradeFk == null ? undefined : gradeFk === 21 ? '8A' : '6B'),
    onOpen: nothing,
  },
  component: PlaceBody,
  decorators: [withMedia],
  render: (args) => (
    <ScrollView>
      <GroupPage>
        <PlaceBody {...args} />
      </GroupPage>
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
export const Area: Story = {
  args: { details: { ...place, areas: [...names('area', 2), { ...north, key: 'area-3' }], kind: 'area' } },
}
export const Empty: Story = { args: { details: { ...place, kind: 'block', located: false } } }
export const Parking: Story = {
  args: {
    actions: <ActionRow onDirections={nothing} onShare={nothing} onShowOnMap={nothing} screen="parking" />,
    coordinates: <CoordinatesRow copied={false} onCopy={nothing} words="50.50000°N, 8.25000°E" />,
    details: { ...place, kind: 'parking', parent: north },
    distance: <DistanceLine kind="distance" onAsk={nothing} words="350 m away" />,
  },
}
export const LongParent: Story = {
  args: {
    details: {
      ...place,
      kind: 'parking',
      parent: { ...north, name: 'The boulders above the old quarry on the far side of the river' },
      region: 'Nordwald',
    },
  },
}
