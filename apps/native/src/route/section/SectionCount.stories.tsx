import type { Meta, StoryObj } from '@storybook/react-native'
import { GroupPage } from '../../ui/group.fixture'
import { SectionCount } from './SectionCount'
import { SectionHeading } from './SectionHeading'

const meta = {
  args: { children: '12 blocks' },
  component: SectionCount,
  decorators: [
    (Story) => (
      <GroupPage>
        <SectionHeading title="Blocks">
          <Story />
        </SectionHeading>
      </GroupPage>
    ),
  ],
} satisfies Meta<typeof SectionCount>
export default meta

type Story = StoryObj<typeof meta>

export const AtAHeading: Story = {}
