import type { Meta, StoryObj } from '@storybook/react-native'
import { useState } from 'react'
import { Button, View } from 'react-native'
import { ActionButton } from '../../../auth/ui/ActionButton'
import { withMedia } from '../../../media/stories.fixture'
import { gradesOf } from '../../../route/gradesOf.fixture'
import { ROW_TOPO } from '../../../topo/drawing/stories.fixture'
import type { RouteRow } from '../routes'
import { listLinks } from './links'
import { RouteList } from './RouteList'

const NAMES = ['Morning Traverse', 'Left Heel', 'Schattenkante', 'The long way around the roof', 'Slab', 'Riss', 'Dach']
const PLACES = [
  ['North Forest', 'Block 4'],
  ['Chironico', 'Nordblock'],
]
const TYPES = ['flash', 'redpoint', 'attempt', 'repeat'] as const

const ROUTES = Array.from({ length: 500 }, (_, id): RouteRow => ({
  gradeFk: [19, 16, 21][id % 3],
  id,
  name: `${NAMES[id % NAMES.length]} ${id + 1}`,
  places: PLACES[id % 2],
  rating: id % 4,
  topo: id % 3 === 2 ? null : ROW_TOPO,
}))
const options = {
  gradeOf: gradesOf({ 16: '6C+', 19: '7A', 21: '8A' }),
  onOpen: () => undefined,
  types: new Map(ROUTES.filter(({ id }) => id % 5 < 4).map(({ id }) => [id, TYPES[id % 4]])),
}
const linksOf = (routes: readonly RouteRow[], read = routes) =>
  listLinks(
    routes.map(({ id }) => id),
    read,
    options,
  )

const CONTROL = <ActionButton inline label="Recent" onPress={() => undefined} small testID="control" />

const meta = {
  // Few rows: Storybook stops the app over 500 of them as a story's settings.
  args: { bottom: 0, links: linksOf(ROUTES.slice(0, 3)) },
  component: RouteList,
  decorators: [withMedia],
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof RouteList>
export default meta
type Story = StoryObj<typeof meta>

/** 500 routes: scroll fast, to the end and back. */
export const Many: Story = {
  render: (args) => <RouteList {...args} links={linksOf(ROUTES)} />,
}
export const Few: Story = {}
/** The list itself is on its way. In the largest text the control stands below the count's bar, never on it. */
export const Loading: Story = {
  args: { control: CONTROL, links: linksOf(ROUTES.slice(0, 12), []), loading: true },
}
/** Only every second step of rows is read: the others keep their places. */
export const NotReadYet: Story = {
  render: (args) => (
    <RouteList
      {...args}
      links={linksOf(
        ROUTES,
        ROUTES.filter(({ id }) => Math.floor(id / 5) % 2 === 0),
      )}
    />
  ),
}
/** What a list has in its title on the profile, at the end of the count's line. */
export const Control: Story = {
  args: { control: CONTROL },
}
/** The buttons let the list arrive, turn the order around, take the second route away and bring a new first one. */
export const Changing: Story = {
  render: function Changing(args) {
    const [arrived, setArrived] = useState(true)
    const [turned, setTurned] = useState(false)
    const [second, setSecond] = useState(true)
    const [extra, setExtra] = useState(false)
    const some = ROUTES.slice(1, 9).filter((_, index) => second || index !== 1)
    const list = [...(extra ? [ROUTES[0]] : []), ...(turned ? [...some].reverse() : some)]
    return (
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          <Button onPress={() => setArrived(!arrived)} testID="arrive" title="Load" />
          <Button onPress={() => setTurned(!turned)} testID="order" title="Order" />
          <Button onPress={() => setSecond(!second)} testID="second" title="Second row" />
          <Button onPress={() => setExtra(!extra)} testID="join" title="New first" />
        </View>
        <RouteList
          {...args}
          // As the page does it.
          key={String(arrived)}
          links={linksOf(
            list,
            list.filter(() => arrived),
          )}
          loading={!arrived}
        />
      </View>
    )
  },
}
