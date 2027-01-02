import type { Meta, StoryObj } from '@storybook/react-native'
import { GroupPage } from '../ui/group.fixture'
import { SelectMark } from './SelectMark'

const meta = {
  args: { selected: false },
  component: SelectMark,
  decorators: [
    (Story) => (
      <GroupPage>
        <Story />
      </GroupPage>
    ),
  ],
} satisfies Meta<typeof SelectMark>
export default meta

type Story = StoryObj<typeof meta>

export const NotTicked: Story = {}
export const Ticked: Story = { args: { selected: true } }
