import type { Meta, StoryObj } from '@storybook/react-native'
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
  ],
} satisfies Meta<typeof BelongsTo>
export default meta

type Story = StoryObj<typeof meta>

export const OneRegion: Story = {}
export const SeveralRegions: Story = { args: { region: 'North Forest' } }
export const Loading: Story = { args: { name: undefined } }
