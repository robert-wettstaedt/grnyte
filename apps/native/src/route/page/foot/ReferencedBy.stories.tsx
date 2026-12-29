import type { Meta, StoryObj } from '@storybook/react-native'
import { withMedia } from '../../../media/stories.fixture'
import { ROW_TOPO } from '../../../topo/drawing/stories.fixture'
import { GroupPage } from '../../../ui/group.fixture'
import { ReferencedBy } from './ReferencedBy'
import type { Reference } from './references'

const nothing = () => undefined
const PLACES: Reference[] = [
  { id: 1, kind: 'sector', name: 'Quarry', within: undefined },
  { id: 2, kind: 'block', name: 'Moss Wall', topo: { view: ROW_TOPO.view }, within: 'Quarry' },
  { id: 3, kind: 'route', name: 'Arc of the roof', topo: ROW_TOPO, within: 'Moss Wall' },
]

const meta = {
  args: { onOpen: nothing, references: PLACES },
  component: ReferencedBy,
  decorators: [
    (Story) => (
      <GroupPage>
        <Story />
      </GroupPage>
    ),
    withMedia,
  ],
} satisfies Meta<typeof ReferencedBy>
export default meta

type Story = StoryObj<typeof meta>

export const Several: Story = {}
export const One: Story = { args: { references: PLACES.slice(2) } }
export const LongNames: Story = {
  args: {
    references: [
      {
        id: 1,
        kind: 'route',
        name: 'The long way around the roof and back to the start',
        within: 'The boulders above the old quarry on the far side',
      },
      PLACES[1],
    ],
  },
}
