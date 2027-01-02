import { FlashList } from '@shopify/flash-list'
import type { Meta, StoryObj } from '@storybook/react-native'
import { useState } from 'react'
import { Button, View } from 'react-native'
import { withMedia } from '../../media/stories.fixture'
import { RouteMarks } from '../../route/row/RouteMarks'
import { ROW_TOPO, ROW_TOPO_GONE } from '../../topo/drawing/stories.fixture'
import { GroupPage } from '../group.fixture'
import { LinkRow } from './LinkRow'

const nothing = () => undefined
const HUNDRED = Array.from({ length: 100 }, (_, index) => index)

const meta = {
  args: { detail: 'Block', icon: 'block', name: 'Moss Wall', onPress: nothing, testID: 'link' },
  component: LinkRow,
  decorators: [
    (Story) => (
      <GroupPage>
        <Story />
      </GroupPage>
    ),
    withMedia,
  ],
} satisfies Meta<typeof LinkRow>
export default meta

type Story = StoryObj<typeof meta>

export const Alone: Story = {}
/** As in a form, which names the place it adds to. */
export const Still: Story = { args: { facts: 'Region Nordwald', onPress: undefined } }
export const WithMore: Story = { args: { facts: 'Region Nordwald' } }
export const WithEnd: Story = {
  args: { detail: 'Route', end: <RouteMarks grade="8A" gradeFk={21} rating={2} />, icon: 'route', spoken: '8A' },
}
export const Loading: Story = { args: { name: undefined } }
export const Photo: Story = { args: { topo: { view: ROW_TOPO.view } } }
export const PhotoWithLine: Story = { args: { detail: undefined, icon: 'route', topo: ROW_TOPO } }
export const PhotoMissing: Story = { args: { topo: ROW_TOPO_GONE } }
/** The buttons give and take the topo and the name, as the first sync does. */
export const Changing: Story = {
  render: function Changing(args) {
    const [drawn, setDrawn] = useState(false)
    const [named, setNamed] = useState(true)
    return (
      <>
        <Button onPress={() => setDrawn(!drawn)} title="Topo" />
        <Button onPress={() => setNamed(!named)} title="Name" />
        <LinkRow {...args} name={named ? args.name : undefined} topo={drawn ? ROW_TOPO : undefined} />
      </>
    )
  },
}
export const Two: Story = {
  render: (args) => (
    <>
      <LinkRow {...args} last={false} />
      <LinkRow {...args} detail="Route in Moss Wall" first={false} icon="route" name="The long way around the roof" />
    </>
  ),
}
/** The trial of the systems' own marks: they must show at once while the list is flung. */
export const HundredTicked: Story = {
  render: (args) => (
    <View style={{ height: 600 }}>
      <FlashList
        data={HUNDRED}
        renderItem={({ index }) => (
          <LinkRow
            {...args}
            first={index === 0}
            last={index === 99}
            name={`Block ${index + 1}`}
            selected={index % 3 === 0}
          />
        )}
      />
    </View>
  ),
}
/** In a list in select mode: a press ticks it. */
export const CanBeTicked: Story = { args: { selected: false } }
export const Ticked: Story = {
  render: function Ticked(args) {
    const [ticked, setTicked] = useState(true)
    return (
      <>
        <LinkRow {...args} last={false} onPress={() => setTicked(!ticked)} selected={ticked} />
        <LinkRow {...args} first={false} icon="route" name="The long way around the roof" selected={false} />
      </>
    )
  },
}
