import type { Meta, StoryObj } from '@storybook/react-native'
import { useRef, useState, type ComponentProps } from 'react'
import { Button, Text, useWindowDimensions, View } from 'react-native'
import { withMedia } from '../../../media/stories.fixture'
import { gradesOf } from '../../../route/gradesOf.fixture'
import { ROW_TOPO, ROW_TOPO_GONE } from '../../../topo/drawing/stories.fixture'
import { GroupPage } from '../../../ui/group.fixture'
import type { PlaceLink, RouteLink } from '../body/data/details'
import { insideOf } from './inside'
import { PlaceList } from './PlaceList'
import type { Kept } from './scroll/kept'

const nothing = () => undefined
const places = (kind: 'area' | 'block', count: number): PlaceLink[] =>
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
/** Names of one and of two lines, so that the rows differ in height. */
const many = Array.from({ length: 41 }, (_, i) => ({
  ...route(
    i + 1,
    i % 7 === 3 ? `Route ${i + 1}, the long way around the roof` : `Route ${i + 1}`,
    i % 2 ? 12 : 21,
    i % 4,
  ),
  topo: i % 2 ? ROW_TOPO : undefined,
}))
const inside = (
  kind: 'area' | 'block' | 'sector',
  rows: { areas?: PlaceLink[]; blocks?: PlaceLink[]; routes?: RouteLink[] },
) =>
  insideOf(
    {
      areas: [],
      blocks: [],
      description: '',
      grades: new Map(),
      kind,
      located: true,
      name: '',
      routeCount: 0,
      routes: [],
      typed: true,
      ...rows,
    },
    {
      gradeOf: gradesOf({ 12: '6B', 21: '8A' }),
      onOpen: nothing,
      types: new Map([
        [2, 'flash'],
        [3, 'attempt'],
        [4, 'redpoint'],
        [6, 'repeat'],
      ]),
    },
  )

/** The list with the height it has in the sheet. */
function Page(props: Pick<ComponentProps<typeof PlaceList>, 'children' | 'foot' | 'inside'>) {
  const scrolls = useRef(new Map<number, Kept>())
  const [viewport, setViewport] = useState(0)
  return (
    <View style={{ height: useWindowDimensions().height }}>
      <GroupPage>
        <PlaceList
          end={16}
          id={1}
          onLayout={({ nativeEvent }) => setViewport(nativeEvent.layout.height)}
          scrolls={scrolls}
          viewport={viewport}
          {...props}
        />
      </GroupPage>
    </View>
  )
}

const meta = {
  args: { children: null, inside: inside('block', { routes: many }) },
  component: Page,
  decorators: [withMedia],
} satisfies Meta<typeof Page>
export default meta

type Story = StoryObj<typeof meta>

export const ManyRoutes: Story = {}
/** The button takes the second route away and brings it back, also while the list is scrolled down. */
export const Changing: Story = {
  render: function Changing() {
    const [all, setAll] = useState(true)
    return (
      <>
        <Button onPress={() => setAll(!all)} title="Second route" />
        <Page inside={inside('block', { routes: all ? many : many.filter((_, index) => index !== 1) })}>{null}</Page>
      </>
    )
  },
}
export const Routes: Story = {
  args: {
    inside: inside('block', {
      routes: [
        { ...route(1, 'Arête', 21, 2), topo: ROW_TOPO },
        { ...route(2, 'Left crack', 12), topo: ROW_TOPO_GONE },
        route(3, 'The long way around the roof', undefined, 1),
      ],
    }),
  },
}
/** The heading ends in how many there are, and the foot stands after the last row. */
export const Blocks: Story = {
  args: {
    foot: <Text style={{ padding: 16 }}>Foot</Text>,
    inside: inside('sector', { blocks: places('block', 12) }),
  },
}
export const Areas: Story = {
  args: {
    inside: inside('area', {
      areas: [...places('area', 2), { key: 'area-3', kind: 'sector', name: 'North Forest' }],
    }),
  },
}
export const NoRows: Story = { args: { inside: undefined } }
