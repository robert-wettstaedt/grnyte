import type { Meta, StoryObj } from '@storybook/react-native'
import { withMedia } from '../../media/stories.fixture'
import { ROW_TOPO } from '../../topo/drawing/stories.fixture'
import { GroupPage } from '../../ui/group.fixture'
import { BelongsTo } from './BelongsTo'

const meta = {
  args: { kind: 'sector', name: 'Quarry', onPress: () => undefined },
  component: BelongsTo,
  decorators: [
    (Story) => (
      <GroupPage>
        <Story />
      </GroupPage>
    ),
    withMedia,
  ],
} satisfies Meta<typeof BelongsTo>
export default meta

type Story = StoryObj<typeof meta>

export const OneRegion: Story = {}
export const SeveralRegions: Story = { args: { region: 'North Forest' } }
export const Block: Story = { args: { kind: 'block', name: 'Moss Wall', topo: { view: ROW_TOPO.view } } }
export const AddTo: Story = { args: { kind: 'region', name: 'Harz', onPress: undefined, title: 'Add to' } }
export const Loading: Story = { args: { name: undefined } }
