import type { Meta, StoryObj } from '@storybook/react-native'
import { useState } from 'react'
import { Button, ScrollView } from 'react-native'
import { ActionButton } from '../../auth/ui/ActionButton'
import { withMedia } from '../../media/stories.fixture'
import { gradesOf } from '../../route/gradesOf.fixture'
import { ROW_TOPO } from '../../topo/drawing/stories.fixture'
import { GroupPage } from '../../ui/group.fixture'
import { ProfileSection } from '../ProfileSection'
import { RouteCard, SHOWN } from './RouteCard'
import type { RouteRow } from './routes'

const NAMES = ['Morning Traverse', 'Left Heel', 'Schattenkante', 'The long way around the roof', 'Slab', 'Riss', 'Dach']
const PLACES = [
  ['North Forest', 'Block 4'],
  ['Chironico', 'Nordblock'],
]
const TYPES = ['flash', 'redpoint', 'attempt', 'repeat'] as const

const ROUTES = Array.from({ length: 20 }, (_, id): RouteRow => ({
  gradeFk: [19, 16, 21][id % 3],
  id,
  name: NAMES[id % NAMES.length],
  places: PLACES[id % 2],
  rating: id % 4,
  topo: id % 3 === 2 ? null : ROW_TOPO,
}))
const types = new Map(ROUTES.map(({ id }) => [id, TYPES[id % 4]]))
const sessions = ({ id }: RouteRow) => `${3 + (id % 5)} sessions`

const meta = {
  args: {
    count: ROUTES.length,
    gradeOf: gradesOf({ 16: '6C+', 19: '7A', 21: '8A' }),
    loading: false,
    onAll: () => undefined,
    onOpen: () => undefined,
    routes: ROUTES.slice(0, SHOWN),
    testID: 'allRoutes',
    types,
  },
  component: RouteCard,
  decorators: [
    (Story) => (
      <ScrollView>
        <GroupPage>
          <Story />
        </GroupPage>
      </ScrollView>
    ),
    withMedia,
  ],
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof RouteCard>
export default meta
type Story = StoryObj<typeof meta>

export const Places: Story = {}
/** Under its title, with the caller's second line. */
export const Projects: Story = {
  render: (args) => (
    <>
      <ProfileSection title="Completed projects">
        <ActionButton inline label="Recent" onPress={() => undefined} small testID="control" />
      </ProfileSection>
      <RouteCard {...args} detailOf={sessions} />
    </>
  ),
}
/** All of a short list: not logged by the climber, without a grade or stars, with a photo that may still come, and
 *  without its place yet. */
export const Sparse: Story = {
  args: {
    count: 3,
    routes: [
      { ...ROUTES[0], topo: undefined },
      { ...ROUTES[1], gradeFk: undefined, rating: undefined, topo: null },
      { ...ROUTES[2], places: [] },
    ],
    types: new Map([[1, 'attempt']]),
  },
}
export const Loading: Story = { args: { loading: true, routes: [] } }
/** The button lets the routes arrive. The card stays as high. */
export const Arriving: Story = {
  render: function Arriving(args) {
    const [arrived, setArrived] = useState(false)
    const routes = args.routes.map((route) => ({ ...route, gradeFk: 19, name: 'Slab' }))
    return (
      <>
        <Button onPress={() => setArrived(!arrived)} title={arrived ? 'Load' : 'Arrive'} />
        <RouteCard {...args} loading={!arrived} routes={arrived ? routes : []} />
        <ProfileSection title="Next section" />
      </>
    )
  },
}
/** The button tells that nobody drew the route. */
export const NoPhoto: Story = {
  render: function NoPhoto(args) {
    const [known, setKnown] = useState(false)
    return (
      <>
        <Button onPress={() => setKnown(!known)} title="Photo" />
        <RouteCard {...args} count={1} routes={[{ ...ROUTES[0], topo: known ? null : undefined }]} />
      </>
    )
  },
}
/** The first button turns the order around, then brings some other and only other routes. The second takes the list's
 *  second route away: of seven, so that the last row goes too. */
export const Changing: Story = {
  render: function Changing(args) {
    const [order, setOrder] = useState(0)
    const [all, setAll] = useState(true)
    const lists = [ROUTES.slice(0, 7), ROUTES.slice(0, 7).reverse(), ROUTES.slice(3, 10), ROUTES.slice(10, 17)]
    const list = lists[order].filter((_, index) => all || index !== 1)
    return (
      <>
        <Button onPress={() => setOrder((order + 1) % lists.length)} title="Order" />
        <Button onPress={() => setAll(!all)} title="Second row" />
        <RouteCard {...args} count={list.length} routes={list.slice(0, SHOWN)} />
        <ProfileSection title="Next section" />
      </>
    )
  },
}
