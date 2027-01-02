import type { Meta, StoryObj } from '@storybook/react-native'
import { GroupPage } from '../../ui/group.fixture'
import { PickerRow } from './PickerRow'

const nothing = () => undefined

const meta = {
  args: { first: true, item: { id: 1, kind: 'sector', title: 'Moss Wall' }, last: true, onPress: nothing },
  component: PickerRow,
  decorators: [
    (Story) => (
      <GroupPage>
        <Story />
      </GroupPage>
    ),
  ],
} satisfies Meta<typeof PickerRow>
export default meta

type Story = StoryObj<typeof meta>

/** A press picks it. */
export const Picked: Story = {}
/** A press leads one level down. */
export const Opens: Story = { args: { item: { id: 1, kind: 'area', openable: true, title: 'Nordwald' } } }
/** A row of a search says where it lies. */
export const WithCrumbs: Story = {
  args: { item: { crumbs: ['Nordwald', 'Moss Wall'], id: 2, kind: 'block', openable: true, title: 'Slab 3' } },
}
export const WithReason: Story = {
  args: { item: { id: 1, kind: 'sector', reason: 'It’s already here', title: 'Moss Wall' } },
}
export const LongReason: Story = {
  args: {
    item: {
      id: 1,
      kind: 'area',
      reason: 'It’s inside the one you’re merging',
      title: 'A sector with a name that does not fit on one line of a phone',
    },
  },
}
/** Only shows what is there. */
export const Informs: Story = { args: { item: { id: 3, info: true, kind: 'block', title: 'Slab 3' } } }
export const Loading: Story = { args: { item: undefined } }
