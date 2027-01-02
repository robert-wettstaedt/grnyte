import type { Meta, StoryObj } from '@storybook/react-native'
import { GroupPage } from '../../ui/group.fixture'
import { VoteCount } from './VoteCount'

const meta = {
  args: { all: 14, words: (count, chosen) => (chosen ? `${count} routes` : `${count} routes graded`) },
  component: VoteCount,
  decorators: [
    (Story) => (
      <GroupPage>
        <Story />
      </GroupPage>
    ),
  ],
} satisfies Meta<typeof VoteCount>
export default meta

type Story = StoryObj<typeof meta>

export const All: Story = {}
export const OneGrade: Story = { args: { selected: { count: 6, grades: [5], id: 5, label: '6A' } } }
