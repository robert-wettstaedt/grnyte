import type { Meta, StoryObj } from '@storybook/react-native'
import { ThemedText } from '../../theme/ThemedText'
import { GroupPage } from '../../ui/group.fixture'
import { SectionHeading } from './SectionHeading'

const meta = {
  args: { title: 'Grade opinions' },
  component: SectionHeading,
  decorators: [
    (Story) => (
      <GroupPage>
        <Story />
      </GroupPage>
    ),
  ],
} satisfies Meta<typeof SectionHeading>
export default meta

type Story = StoryObj<typeof meta>

export const Alone: Story = {}
/** With the largest text the count stands below. */
export const WithCount: Story = { args: { children: <ThemedText>12 votes</ThemedText> } }
