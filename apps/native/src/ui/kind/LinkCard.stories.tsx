import type { Meta, StoryObj } from '@storybook/react-native'
import { useState } from 'react'
import { Button } from 'react-native'
import { withMedia } from '../../media/stories.fixture'
import { RouteMarks } from '../../route/row/RouteMarks'
import { SeeAllRow } from '../../route/section/SeeAllRow'
import { ROW_TOPO } from '../../topo/drawing/stories.fixture'
import { GroupPage } from '../group.fixture'
import type { CardLink } from './CardRow'
import { LinkCard } from './LinkCard'

const onPress = () => undefined
const links: CardLink[] = [
  { key: 'area-1', kind: 'area', name: 'North Forest', onPress },
  { key: 'area-2', kind: 'sector', name: 'Quarry', onPress },
  { key: 'block-1', kind: 'block', name: 'Moss Wall', onPress, topo: { view: ROW_TOPO.view }, within: 'Quarry' },
  {
    end: <RouteMarks grade="8A" gradeFk={21} rating={2} />,
    key: 'route-1',
    kind: 'route',
    name: 'The long way around the roof',
    onPress,
    spoken: '8A',
    topo: ROW_TOPO,
    within: 'Moss Wall',
  },
]

const meta = {
  args: { links },
  component: LinkCard,
  decorators: [
    (Story) => (
      <GroupPage>
        <Story />
      </GroupPage>
    ),
    withMedia,
  ],
} satisfies Meta<typeof LinkCard>
export default meta

type Story = StoryObj<typeof meta>

export const Mixed: Story = {}
export const One: Story = { args: { links: links.slice(0, 1) } }
/** Only some of them, with a way to all. */
export const Foot: Story = {
  args: { foot: <SeeAllRow label="Show all 24" onPress={onPress} testID="all" /> },
}
/** Below a heading such as "Routes". */
export const Alike: Story = {
  args: {
    alike: true,
    links: ['The long way around the roof', 'Slab'].map((name) => ({
      ...links[3],
      key: name,
      name,
      topo: name === 'Slab' ? undefined : ROW_TOPO,
      within: undefined,
    })),
  },
}
/** The button takes the second row away and brings it back. */
export const Changing: Story = {
  render: function Changing({ links }) {
    const [all, setAll] = useState(true)
    return (
      <>
        <Button onPress={() => setAll(!all)} title="Second row" />
        <LinkCard links={all ? links : links.filter((_, index) => index !== 1)} />
      </>
    )
  },
}
