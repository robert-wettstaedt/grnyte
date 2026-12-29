import type { Meta, StoryObj } from '@storybook/react-native'
import { ActionRow } from '../../../actions/ActionRow'
import { GroupPage } from '../../../ui/group.fixture'
import { DistanceLine } from '../../location/line/DistanceLine'
import { CoordinatesRow } from './coordinates/CoordinatesRow'
import type { PlaceLink } from './data/details'
import { PlaceBody } from './PlaceBody'

const nothing = () => undefined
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
        save={{ onToggle: nothing, saved: false }}
        screen="block"
      />
    ),
    details: {
      ...place,
      kind: 'block',
      parent: north,
    },
    onOpen: nothing,
  },
  component: PlaceBody,
  decorators: [
    (Story) => (
      <GroupPage>
        <Story />
      </GroupPage>
    ),
  ],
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
