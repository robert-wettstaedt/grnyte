import type { Meta, StoryObj } from '@storybook/react-native'
import { GroupPage } from '../../../ui/group.fixture'
import { UpdatedLine } from './UpdatedLine'

const meta = {
  args: { text: 'Updated 3 days ago by Mia' },
  component: UpdatedLine,
  decorators: [
    (Story) => (
      <GroupPage>
        <Story />
      </GroupPage>
    ),
  ],
} satisfies Meta<typeof UpdatedLine>
export default meta

type Story = StoryObj<typeof meta>

export const Updated: Story = {}
export const Long: Story = { args: { text: 'Aktualisiert am 14. September 2025 von somebody_with_a_very_long_name' } }
