import type { Meta, StoryObj } from '@storybook/react-native'
import { RouteMarks } from '../../route/RouteMarks'
import { GroupPage } from '../group.fixture'
import { LinkRow } from './LinkRow'

const nothing = () => undefined

const meta = {
  args: { detail: 'Block', icon: 'block', name: 'Moss Wall', onPress: nothing, testID: 'link' },
  component: LinkRow,
  decorators: [
    (Story) => (
      <GroupPage>
        <Story />
      </GroupPage>
    ),
  ],
} satisfies Meta<typeof LinkRow>
export default meta

type Story = StoryObj<typeof meta>

export const Alone: Story = {}
export const WithMore: Story = { args: { facts: 'Region Nordwald' } }
export const WithEnd: Story = {
  args: { detail: 'Route', end: <RouteMarks grade="8A" gradeFk={21} rating={2} />, icon: 'route', spoken: '8A' },
}
export const Loading: Story = { args: { name: undefined } }
export const Two: Story = {
  render: (args) => (
    <>
      <LinkRow {...args} last={false} />
      <LinkRow {...args} detail="Route in Moss Wall" first={false} icon="route" name="The long way around the roof" />
    </>
  ),
}
