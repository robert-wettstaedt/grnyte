import type { Meta, StoryObj } from '@storybook/react-native'
import { GroupPage } from '../../ui/group.fixture'
import { Opinion } from './Opinion'

const meta = {
  args: { ascent: { gradeFk: 16, rating: 2 }, facts: '8°C · 45%', gradeOf: () => '7A' },
  component: Opinion,
  decorators: [
    (Story) => (
      <GroupPage>
        <Story />
      </GroupPage>
    ),
  ],
} satisfies Meta<typeof Opinion>
export default meta
type Story = StoryObj<typeof meta>

export const Full: Story = {}
export const GradeOnly: Story = { args: { ascent: { gradeFk: 16 }, facts: undefined } }
export const StarsOnly: Story = { args: { ascent: { rating: 3 }, facts: undefined } }
export const FactsOnly: Story = { args: { ascent: {} } }
