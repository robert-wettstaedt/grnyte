import type { Meta, StoryObj } from '@storybook/react-native'
import { useState } from 'react'
import { ScrollView } from 'react-native'
import { withMedia } from '../../media/stories.fixture'
import { gradesOf } from '../../route/gradesOf.fixture'
import { ROW_TOPO } from '../../topo/drawing/stories.fixture'
import { GroupPage } from '../../ui/group.fixture'
import { SHOWN } from '../routes/RouteCard'
import type { RouteRow } from '../routes/routes'
import { sortProjects, type ProjectOrder } from './order/order'
import { ProjectSection } from './ProjectSection'
import { sessionsLine } from './sections'

const NAMES = ['Morning Traverse', 'Left Heel', 'Schattenkante', 'The long way around the roof', 'Slab', 'Riss', 'Dach']
const ROUTES = Array.from({ length: 9 }, (_, id): RouteRow => ({
  gradeFk: [19, 16, 21][id % 3],
  id,
  name: NAMES[id % NAMES.length],
  places: ['North Forest', 'Block 4'],
  rating: id % 4,
  topo: id % 3 === 2 ? null : ROW_TOPO,
}))
/** The later a route, the earlier its last session, and every third has the most sessions. */
const PROJECTS = ROUTES.map(({ id }) => ({
  lastSession: 100 - id,
  routeFk: id,
  sessions: id % 3 === 2 ? 7 : 3 + (id % 2),
}))
const attempts = new Map(ROUTES.map(({ id }) => [id, 'attempt' as const]))
const sends = new Map(ROUTES.map(({ id }) => [id, id % 2 ? ('repeat' as const) : ('redpoint' as const)]))

const meta = {
  args: {
    count: PROJECTS.length,
    detailOf: sessionsLine(PROJECTS),
    gradeOf: gradesOf({ 16: '6C+', 19: '7A', 21: '8A' }),
    loading: false,
    onAll: () => undefined,
    onOpen: () => undefined,
    onOrder: () => undefined,
    order: 'recent',
    routes: ROUTES.slice(0, SHOWN),
    testID: 'openProjects',
    title: 'Open projects',
    types: attempts,
  },
  component: ProjectSection,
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
} satisfies Meta<typeof ProjectSection>
export default meta
type Story = StoryObj<typeof meta>

/** More than six: the last row leads to all of them. */
export const Open: Story = {}
export const Completed: Story = {
  args: {
    count: 3,
    routes: ROUTES.slice(0, 3),
    testID: 'completedProjects',
    title: 'Completed projects',
    types: sends,
  },
}
/** The routes are on their way: as many placeholders as rows will come. */
export const Loading: Story = { args: { loading: true, routes: [] } }

/** The menu sorts the list, and the rows slide to their places. */
function Ordered(args: Story['args']) {
  const [order, setOrder] = useState<ProjectOrder>('recent')
  const routes = sortProjects(PROJECTS, order)
    .slice(0, SHOWN)
    .map(({ routeFk }) => ROUTES[routeFk])
  return <ProjectSection {...meta.args} {...args} onOrder={setOrder} order={order} routes={routes} />
}
export const AnotherOrder: Story = { render: (args) => <Ordered {...args} /> }
