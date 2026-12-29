import type { Meta, StoryObj } from '@storybook/react-native'
import { ScrollView } from 'react-native'
import { ActionRow } from '../../actions/ActionRow'
import { DistanceLine } from '../../map/location/line/DistanceLine'
import { MarkdownText } from '../../markdown/text/MarkdownText'
import { withMedia } from '../../media/stories.fixture'
import { LINES, ROW_TOPO } from '../../topo/drawing/stories.fixture'
import { TopoPicture } from '../../topo/picture/TopoPicture'
import { GroupPage } from '../../ui/group.fixture'
import type { RoutePage } from '../data/routePage'
import { DrawRow } from './DrawRow'
import { RouteBody } from './RouteBody'

const nothing = () => undefined
const route: RoutePage = {
  block: { id: 1, name: 'Moss Wall', topo: { view: ROW_TOPO.view } },
  createdBy: 1,
  description: '',
  firstAscents: [{ name: 'Mira', userId: 1 }],
  firstAscentYear: 2019,
  gradeFk: 7,
  id: 1,
  name: 'Arc of the roof',
  originalGradeFk: 7,
  pending: false,
  rating: 2,
  region: 'Nordwald',
  regionFk: 1,
  siblings: [],
  spot: undefined,
  tags: ['slab', 'highball', 'morning shade'],
}
const menu = { entries: ['report' as const], onSelect: nothing }
const save = { count: 4, onToggle: nothing, saved: false }

const meta = {
  args: {
    actions: (
      <ActionRow
        menu={menu}
        onDirections={nothing}
        onShare={nothing}
        onShowOnMap={nothing}
        save={save}
        screen="route"
      />
    ),
    description: (
      <MarkdownText
        grades={[]}
        markdown="Start on the low rail and follow the arête to the lip. The crux is the long move to the sloper."
      />
    ),
    distance: <DistanceLine kind="distance" onAsk={nothing} words="1.2 km away" />,
    onBlock: nothing,
    route,
    topo: (
      <TopoPicture
        lines={LINES.map((line) => ({ ...line, number: undefined }))}
        marked={2}
        onOpen={nothing}
        topo={{ height: 3000, path: '/topo.jpg', width: 4000 }}
      />
    ),
  },
  component: RouteBody,
  decorators: [withMedia],
  render: (args) => (
    <GroupPage>
      <ScrollView>
        <RouteBody {...args} />
      </ScrollView>
    </GroupPage>
  ),
} satisfies Meta<typeof RouteBody>
export default meta

type Story = StoryObj<typeof meta>

export const Full: Story = {}
/** A reader of one region. */
export const OneRegion: Story = { args: { route: { ...route, region: undefined } } }
/** Nothing but its name is known. */
export const Bare: Story = {
  args: {
    actions: <ActionRow menu={menu} onShare={nothing} save={{ ...save, count: 0 }} screen="route" />,
    description: undefined,
    distance: undefined,
    route: { ...route, firstAscents: [], firstAscentYear: undefined, region: undefined, tags: [] },
    topo: undefined,
  },
}
export const Undrawn: Story = { args: { topo: <DrawRow /> } }
export const SeveralClimbers: Story = {
  args: { route: { ...route, firstAscents: ['Mira', 'Jonas', 'Lena'].map((name) => ({ name, userId: undefined })) } },
}
export const YearOnly: Story = { args: { route: { ...route, firstAscents: [] } } }
export const Loading: Story = { args: { route: undefined } }
/** The route is there, and its topos are not. */
export const LoadingTopos: Story = { args: { parent: route, route: undefined } }
